use js_sys::{Array, Object, Reflect};
use wasm_bindgen::{JsCast, JsValue};

fn build_state_obj(score: i32, resolved: &[String], active_node: &str, active_step: usize) -> Object {
    let obj = Object::new();
    let _ = Reflect::set(&obj, &"score".into(), &JsValue::from_f64(score as f64));
    let arr = Array::new();
    for id in resolved {
        arr.push(&JsValue::from_str(id));
    }
    let _ = Reflect::set(&obj, &"resolved".into(), &arr);
    let _ = Reflect::set(&obj, &"activeNode".into(), &JsValue::from_str(active_node));
    let _ = Reflect::set(&obj, &"activeStep".into(), &JsValue::from_f64(active_step as f64));
    obj
}

fn ensure_scene_script_loaded() {
    let Some(doc) = web_sys::window().and_then(|w| w.document()) else {
        return;
    };
    if doc.query_selector("script[data-sentinel-scene]").ok().flatten().is_some() {
        return;
    }
    let Some(head) = doc.head() else {
        return;
    };
    let Ok(script) = doc.create_element("script") else {
        return;
    };
    let _ = script.set_attribute("type", "module");
    let _ = script.set_attribute("src", "/sentinel-scene.js");
    let _ = script.set_attribute("data-sentinel-scene", "1");
    let _ = head.append_child(&script);
}

pub fn mount_scene(
    canvas_id: &str,
    score: i32,
    resolved: &[String],
    active_node: &str,
    active_step: usize,
) {
    let Some(win) = web_sys::window() else {
        return;
    };
    let state = build_state_obj(score, resolved, active_node, active_step);
    let Ok(api) = Reflect::get(&win, &"sentinelScene".into()) else {
        return;
    };
    if api.is_undefined() || api.is_null() {
        // Queue mount and lazy-load the Three.js particle bundle strictly on Landing
        let pending = Object::new();
        let _ = Reflect::set(&pending, &"canvasId".into(), &JsValue::from_str(canvas_id));
        let _ = Reflect::set(&pending, &"state".into(), &state);
        let _ = Reflect::set(&win, &"__sentinelPendingMount".into(), &pending);
        ensure_scene_script_loaded();
        return;
    }
    if let Ok(mount_fn) = Reflect::get(&api, &"mount".into()) {
        if let Some(f) = mount_fn.dyn_ref::<js_sys::Function>() {
            let _ = f.call2(&api, &JsValue::from_str(canvas_id), &state);
        }
    }
}

pub fn update_scene(score: i32, resolved: &[String], active_node: &str, active_step: usize) {
    let Some(win) = web_sys::window() else {
        return;
    };
    let state = build_state_obj(score, resolved, active_node, active_step);
    let Ok(api) = Reflect::get(&win, &"sentinelScene".into()) else {
        return;
    };
    if api.is_undefined() || api.is_null() {
        if let Ok(pending) = Reflect::get(&win, &"__sentinelPendingMount".into()) {
            if !pending.is_undefined() && !pending.is_null() {
                let _ = Reflect::set(&pending, &"state".into(), &state);
            }
        }
        return;
    }
    if let Ok(update_fn) = Reflect::get(&api, &"update".into()) {
        if let Some(f) = update_fn.dyn_ref::<js_sys::Function>() {
            let _ = f.call1(&api, &state);
        }
    }
}

pub fn dispose_scene() {
    let Some(win) = web_sys::window() else {
        return;
    };
    let _ = Reflect::set(&win, &"__sentinelPendingMount".into(), &JsValue::NULL);
    let Ok(api) = Reflect::get(&win, &"sentinelScene".into()) else {
        return;
    };
    if api.is_undefined() || api.is_null() {
        return;
    }
    if let Ok(dispose_fn) = Reflect::get(&api, &"dispose".into()) {
        if let Some(f) = dispose_fn.dyn_ref::<js_sys::Function>() {
            let _ = f.call0(&api);
        }
    }
}
