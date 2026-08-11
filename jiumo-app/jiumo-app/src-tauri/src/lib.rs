use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::State;
use tauri::Manager;

// ==================== 数据结构 ====================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Category {
    pub id: u32,
    pub name: String,
    pub icon: String,
    pub parent_id: Option<u32>,
    pub sort_order: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub children: Option<Vec<Category>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExpenseRecord {
    pub id: u32,
    pub amount: f64,
    pub category_id: u32,
    pub date: String,
    pub note: String,
    pub created_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub category_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub parent_category_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub category_icon: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AddExpenseData {
    pub amount: f64,
    #[serde(rename = "categoryId")]
    pub category_id: u32,
    pub date: String,
    pub note: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ExpenseFilters {
    #[serde(rename = "startDate")]
    pub start_date: Option<String>,
    #[serde(rename = "endDate")]
    pub end_date: Option<String>,
    #[serde(rename = "categoryId")]
    pub category_id: Option<u32>,
}

// ==================== 应用状态 ====================

struct AppState {
    data_dir: PathBuf,
    categories: Vec<Category>,
    expenses: Vec<ExpenseRecord>,
    next_id: u32,
}

impl AppState {
    fn new(data_dir: PathBuf) -> Self {
        let mut state = Self {
            data_dir,
            categories: Vec::new(),
            expenses: Vec::new(),
            next_id: 1,
        };
        state.load();
        if state.categories.is_empty() {
            state.init_default_categories();
        }
        state
    }

    fn expenses_file(&self) -> PathBuf {
        self.data_dir.join("expenses.json")
    }

    fn categories_file(&self) -> PathBuf {
        self.data_dir.join("categories.json")
    }

    fn load(&mut self) {
        let _ = fs::create_dir_all(&self.data_dir);
        if let Ok(raw) = fs::read_to_string(self.categories_file()) {
            if let Ok(data) = serde_json::from_str::<Vec<Category>>(&raw) {
                self.categories = data;
            }
        }
        if let Ok(raw) = fs::read_to_string(self.expenses_file()) {
            if let Ok(data) = serde_json::from_str::<Vec<ExpenseRecord>>(&raw) {
                if let Some(max_id) = data.iter().map(|e| e.id).max() {
                    self.next_id = max_id + 1;
                }
                self.expenses = data;
            }
        }
    }

    fn save_expenses(&self) {
        let _ = fs::create_dir_all(&self.data_dir);
        if let Ok(json) = serde_json::to_string_pretty(&self.expenses) {
            let _ = fs::write(self.expenses_file(), json);
        }
    }

    fn save_categories(&self) {
        let _ = fs::create_dir_all(&self.data_dir);
        if let Ok(json) = serde_json::to_string_pretty(&self.categories) {
            let _ = fs::write(self.categories_file(), json);
        }
    }

    fn init_default_categories(&mut self) {
        let defaults = vec![
            ("餐饮饮食", "🍜", vec!["三餐", "外卖", "零食", "饮品", "聚餐", "食材采购"]),
            ("交通出行", "🚗", vec!["公交/地铁", "打车", "加油/充电", "停车费", "共享单车", "火车/飞机/长途"]),
            ("购物消费", "🛒", vec!["服饰鞋包", "数码电子", "日用品", "美妆护肤", "家居装饰", "母婴用品"]),
            ("居家生活", "🏠", vec!["房租/房贷", "水电网费", "物业费", "维修维护", "日常杂货"]),
            ("娱乐休闲", "🎮", vec!["电影/演出", "游戏", "旅游度假", "运动健身", "KTV/酒吧/聚会"]),
            ("医疗健康", "💊", vec!["门诊/住院", "药品", "体检/保健", "健身卡/器械"]),
            ("教育学习", "📚", vec!["书籍", "线上课程", "线下培训", "文具用品"]),
            ("人情往来", "🎁", vec!["送礼", "红包/礼金", "请客吃饭", "慈善捐款"]),
            ("金融理财", "💰", vec!["保险缴费", "投资亏损/手续费", "贷款还款", "银行手续费"]),
            ("其他支出", "📦", vec!["快递/邮寄", "宠物", "其他杂项"]),
        ];

        let mut id = 1u32;
        for (i, (name, icon, children)) in defaults.iter().enumerate() {
            let parent_id = id;
            self.categories.push(Category {
                id: parent_id,
                name: name.to_string(),
                icon: icon.to_string(),
                parent_id: None,
                sort_order: i as u32,
                children: None,
            });
            id += 1;
            for (j, child_name) in children.iter().enumerate() {
                self.categories.push(Category {
                    id,
                    name: child_name.to_string(),
                    icon: String::new(),
                    parent_id: Some(parent_id),
                    sort_order: j as u32,
                    children: None,
                });
                id += 1;
            }
        }
        self.save_categories();
    }
}

// ==================== IPC 命令 ====================

#[tauri::command]
fn get_categories(state: State<'_, Mutex<AppState>>) -> Result<Vec<Category>, String> {
    let app = state.lock().map_err(|e| e.to_string())?;
    let parents: Vec<Category> = app
        .categories
        .iter()
        .filter(|c| c.parent_id.is_none())
        .cloned()
        .collect();
    let children: Vec<Category> = app
        .categories
        .iter()
        .filter(|c| c.parent_id.is_some())
        .cloned()
        .collect();

    let mut result: Vec<Category> = parents
        .into_iter()
        .map(|p| {
            let mut parent = p;
            let mut child_list: Vec<Category> = children
                .iter()
                .filter(|c| c.parent_id == Some(parent.id))
                .cloned()
                .collect();
            child_list.sort_by_key(|c| c.sort_order);
            parent.children = Some(child_list);
            parent
        })
        .collect();
    result.sort_by_key(|c| c.sort_order);
    Ok(result)
}

#[tauri::command]
fn add_expense(data: AddExpenseData, state: State<'_, Mutex<AppState>>) -> Result<ExpenseRecord, String> {
    let mut app = state.lock().map_err(|e| e.to_string())?;
    let cat = app.categories.iter().find(|c| c.id == data.category_id).cloned();
    let parent_cat = cat.as_ref().and_then(|c| {
        c.parent_id.and_then(|pid| app.categories.iter().find(|pc| pc.id == pid).cloned())
    });

    let category_name = cat.as_ref().map(|c| c.name.clone()).unwrap_or_else(|| "未知".into());
    let parent_category_name = parent_cat.as_ref().map(|c| c.name.clone()).unwrap_or_default();
    let category_icon = parent_cat.as_ref().map(|c| c.icon.clone())
        .or_else(|| cat.as_ref().map(|c| c.icon.clone()))
        .unwrap_or_default();

    let record = ExpenseRecord {
        id: app.next_id,
        amount: data.amount,
        category_id: data.category_id,
        date: data.date,
        note: data.note.unwrap_or_default(),
        created_at: chrono::Local::now().format("%Y-%m-%d %H:%M:%S").to_string(),
        category_name: Some(category_name),
        parent_category_name: Some(parent_category_name),
        category_icon: Some(category_icon),
    };

    app.next_id += 1;
    app.expenses.push(record.clone());
    app.save_expenses();
    Ok(record)
}

#[tauri::command]
fn get_expenses(filters: Option<ExpenseFilters>, state: State<'_, Mutex<AppState>>) -> Result<Vec<ExpenseRecord>, String> {
    let app = state.lock().map_err(|e| e.to_string())?;
    let mut result: Vec<ExpenseRecord> = app.expenses.clone();

    if let Some(f) = &filters {
        if let Some(ref start) = f.start_date {
            result.retain(|e| e.date >= *start);
        }
        if let Some(ref end) = f.end_date {
            result.retain(|e| e.date <= *end);
        }
        if let Some(cat_id) = f.category_id {
            if let Some(cat) = app.categories.iter().find(|c| c.id == cat_id) {
                if cat.parent_id.is_none() {
                    let child_ids: Vec<u32> = app
                        .categories
                        .iter()
                        .filter(|c| c.parent_id == Some(cat_id))
                        .map(|c| c.id)
                        .collect();
                    result.retain(|e| child_ids.contains(&e.category_id));
                } else {
                    result.retain(|e| e.category_id == cat_id);
                }
            }
        }
    }

    result.sort_by(|a, b| {
        b.date.cmp(&a.date)
            .then_with(|| b.created_at.cmp(&a.created_at))
    });

    Ok(result)
}

// ==================== 应用入口 ====================

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            // 数据目录：用户数据目录下的 jiumo-data
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| PathBuf::from("."))
                .join("data");
            let state = AppState::new(data_dir);
            app.manage(Mutex::new(state));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_categories,
            add_expense,
            get_expenses
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
