use crate::data::ScreenId;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Route {
    Landing,
    Cockpit(ScreenId),
}

impl Route {
    pub fn from_path(path: &str) -> Self {
        match path.trim_end_matches('/') {
            "" | "/landing" => Route::Landing,
            "/overview" | "/cockpit" => Route::Cockpit(ScreenId::Overview),
            "/risks" => Route::Cockpit(ScreenId::Risks),
            "/map" => Route::Cockpit(ScreenId::Graph),
            "/gate" => Route::Cockpit(ScreenId::Readiness),
            "/trace" => Route::Cockpit(ScreenId::Investigator),
            "/decisions" => Route::Cockpit(ScreenId::Decisions),
            "/actions" => Route::Cockpit(ScreenId::Actions),
            "/settings" => Route::Cockpit(ScreenId::Settings),
            _ => Route::Landing,
        }
    }

    pub fn to_path(self) -> &'static str {
        match self {
            Route::Landing => "/",
            Route::Cockpit(ScreenId::Overview) => "/overview",
            Route::Cockpit(ScreenId::Risks) => "/risks",
            Route::Cockpit(ScreenId::Graph) => "/map",
            Route::Cockpit(ScreenId::Readiness) => "/gate",
            Route::Cockpit(ScreenId::Investigator) => "/trace",
            Route::Cockpit(ScreenId::Decisions) => "/decisions",
            Route::Cockpit(ScreenId::Actions) => "/actions",
            Route::Cockpit(ScreenId::Settings) => "/settings",
        }
    }
}

pub fn current_route() -> Route {
    web_sys::window()
        .and_then(|w| w.location().pathname().ok())
        .map(|p| Route::from_path(&p))
        .unwrap_or(Route::Landing)
}

pub fn push_route_url(route: Route) {
    if let Some(win) = web_sys::window() {
        if let Ok(history) = win.history() {
            let current = win.location().pathname().unwrap_or_default();
            let target = route.to_path();
            if current != target {
                let _ = history.push_state_with_url(&wasm_bindgen::JsValue::NULL, "", Some(target));
            }
        }
    }
}

/// Executes state updates cleanly without shaking the outer viewport/chrome.
/// Individual content panels and the sidebar sliding pill animate smoothly in CSS.
pub fn transition_view<F>(_direction: &'static str, update: F)
where
    F: FnOnce() + 'static,
{
    update();
}
