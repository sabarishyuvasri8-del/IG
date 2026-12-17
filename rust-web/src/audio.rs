use wasm_bindgen::JsCast;
use web_sys::{AudioContext, OscillatorType};

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum SoundEffect {
    Click,
    Tab,
    Toggle,
    Success,
    Alert,
}

/// Plays a subtle native Web Audio API micro-interaction tone directly from Rust/Wasm.
pub fn play_sound(effect: SoundEffect, enabled: bool) {
    if !enabled {
        return;
    }

    let Ok(ctx) = AudioContext::new() else {
        return;
    };

    let now = ctx.current_time();
    let Ok(osc) = ctx.create_oscillator() else {
        return;
    };
    let Ok(gain) = ctx.create_gain() else {
        return;
    };

    match effect {
        SoundEffect::Click => {
            osc.set_type(OscillatorType::Sine);
            let _ = osc.frequency().set_value_at_time(520.0, now);
            let _ = osc.frequency().exponential_ramp_to_value_at_time(320.0, now + 0.045);
            let _ = gain.gain().set_value_at_time(0.035, now);
            let _ = gain.gain().exponential_ramp_to_value_at_time(0.0001, now + 0.05);
            let _ = osc.connect_with_audio_node(&gain);
            let _ = gain.connect_with_audio_node(&ctx.destination());
            let _ = osc.start_with_when(now);
            let _ = osc.stop_with_when(now + 0.055);
        }
        SoundEffect::Tab => {
            osc.set_type(OscillatorType::Triangle);
            let _ = osc.frequency().set_value_at_time(440.0, now);
            let _ = osc.frequency().exponential_ramp_to_value_at_time(620.0, now + 0.06);
            let _ = gain.gain().set_value_at_time(0.025, now);
            let _ = gain.gain().exponential_ramp_to_value_at_time(0.0001, now + 0.065);
            let _ = osc.connect_with_audio_node(&gain);
            let _ = gain.connect_with_audio_node(&ctx.destination());
            let _ = osc.start_with_when(now);
            let _ = osc.stop_with_when(now + 0.07);
        }
        SoundEffect::Toggle => {
            osc.set_type(OscillatorType::Sine);
            let _ = osc.frequency().set_value_at_time(660.0, now);
            let _ = osc.frequency().exponential_ramp_to_value_at_time(880.0, now + 0.05);
            let _ = gain.gain().set_value_at_time(0.03, now);
            let _ = gain.gain().exponential_ramp_to_value_at_time(0.0001, now + 0.06);
            let _ = osc.connect_with_audio_node(&gain);
            let _ = gain.connect_with_audio_node(&ctx.destination());
            let _ = osc.start_with_when(now);
            let _ = osc.stop_with_when(now + 0.065);
        }
        SoundEffect::Success => {
            osc.set_type(OscillatorType::Sine);
            let _ = osc.frequency().set_value_at_time(523.25, now);
            let _ = osc.frequency().set_value_at_time(659.25, now + 0.065);
            let _ = osc.frequency().set_value_at_time(783.99, now + 0.13);
            let _ = gain.gain().set_value_at_time(0.04, now);
            let _ = gain.gain().exponential_ramp_to_value_at_time(0.0001, now + 0.24);
            let _ = osc.connect_with_audio_node(&gain);
            let _ = gain.connect_with_audio_node(&ctx.destination());
            let _ = osc.start_with_when(now);
            let _ = osc.stop_with_when(now + 0.25);
        }
        SoundEffect::Alert => {
            osc.set_type(OscillatorType::Triangle);
            let _ = osc.frequency().set_value_at_time(320.0, now);
            let _ = osc.frequency().set_value_at_time(240.0, now + 0.09);
            let _ = gain.gain().set_value_at_time(0.045, now);
            let _ = gain.gain().exponential_ramp_to_value_at_time(0.0001, now + 0.20);
            let _ = osc.connect_with_audio_node(&gain);
            let _ = gain.connect_with_audio_node(&ctx.destination());
            let _ = osc.start_with_when(now);
            let _ = osc.stop_with_when(now + 0.21);
        }
    }

    // Close context cleanly after playback completes.
    if let Some(win) = web_sys::window() {
        let cb = wasm_bindgen::closure::Closure::once(move || {
            let _ = ctx.close();
        });
        let _ = win.set_timeout_with_callback_and_timeout_and_arguments_0(
            cb.as_ref().unchecked_ref(),
            350,
        );
        cb.forget();
    }
}
