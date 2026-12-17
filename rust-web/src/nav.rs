use js_sys::{Function, Reflect};
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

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

/// Runs a DOM state update wrapped in the native View Transitions API when supported,
/// setting `data-nav-dir` on <html> so CSS applies directional slide-fade transitions.
pub fn transition_view<F>(direction: &'static str, update: F)
where
    F: FnOnce() + 'static,
{
    let Some(win) = web_sys::window() else {
        update();
        return;
    };
    let Some(doc) = win.document() else {
        update();
        return;
    };

    // Respect user reduced-motion setting before invoking transition snapshot
    let reduced = win
        .match_media("(prefers-reduced-motion: reduce)")
        .ok()
        .flatten()
        .map(|m| m.matches())
        .unwrap_or(false);

    if reduced {
        update();
        return;
    }

    if let Some(root) = doc.document_element() {
        let _ = root.set_attribute("data-nav-dir", direction);
    }

    if let Ok(svt_val) = Reflect::get(&doc, &"startViewTransition".into()) {
        if let Some(svt_fn) = svt_val.dyn_ref::<Function>() {
            let cb = Closure::once_into_js(update);
            let _ = svt_fn.call1(&doc, &cb);
            return;
        }
    }

    update();
}
