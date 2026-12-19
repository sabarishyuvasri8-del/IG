use std::cell::RefCell;
use wasm_bindgen_futures::{spawn_local, JsFuture};
use web_sys::{AudioContext, AudioContextState, OscillatorType};

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum SoundEffect {
    Click,
    Tab,
    Toggle,
    Success,
}

thread_local! {
    // Reuse a single AudioContext to prevent browser limit exhaustion and closure leaks.
    static AUDIO_CTX: RefCell<Option<AudioContext>> = const { RefCell::new(None) };
}

fn acquire_audio_context() -> Option<AudioContext> {
    AUDIO_CTX.with(|cell| {
        let mut slot = cell.borrow_mut();
        if slot
            .as_ref()
            .is_some_and(|ctx| ctx.state() == AudioContextState::Closed)
        {
            *slot = None;
        }
        if slot.is_none() {
            if let Ok(ctx) = AudioContext::new() {
                *slot = Some(ctx);
            }
        }
        slot.clone()
    })
}

fn schedule_tone(ctx: &AudioContext, effect: SoundEffect) {
    let now = ctx.current_time();
    let Ok(osc) = ctx.create_oscillator() else {
        return;
    };
    let Ok(gain) = ctx.create_gain() else {
        return;
    };

    let stop_at = match effect {
        SoundEffect::Click => {
            osc.set_type(OscillatorType::Sine);
            let _ = osc.frequency().set_value_at_time(520.0, now);
            let _ = osc
                .frequency()
                .exponential_ramp_to_value_at_time(320.0, now + 0.045);
            let _ = gain.gain().set_value_at_time(0.035, now);
            let _ = gain.gain().exponential_ramp_to_value_at_time(0.0001, now + 0.05);
            0.055
        }
        SoundEffect::Tab => {
            osc.set_type(OscillatorType::Triangle);
            let _ = osc.frequency().set_value_at_time(440.0, now);
            let _ = osc
                .frequency()
                .exponential_ramp_to_value_at_time(620.0, now + 0.06);
            let _ = gain.gain().set_value_at_time(0.025, now);
            let _ = gain
                .gain()
                .exponential_ramp_to_value_at_time(0.0001, now + 0.065);
            0.07
        }
        SoundEffect::Toggle => {
            osc.set_type(OscillatorType::Sine);
            let _ = osc.frequency().set_value_at_time(660.0, now);
            let _ = osc
                .frequency()
                .exponential_ramp_to_value_at_time(880.0, now + 0.05);
            let _ = gain.gain().set_value_at_time(0.03, now);
            let _ = gain.gain().exponential_ramp_to_value_at_time(0.0001, now + 0.06);
            0.065
        }
        SoundEffect::Success => {
            osc.set_type(OscillatorType::Sine);
            let _ = osc.frequency().set_value_at_time(523.25, now);
            let _ = osc.frequency().set_value_at_time(659.25, now + 0.065);
            let _ = osc.frequency().set_value_at_time(783.99, now + 0.13);
            let _ = gain.gain().set_value_at_time(0.04, now);
            let _ = gain.gain().exponential_ramp_to_value_at_time(0.0001, now + 0.24);
            0.25
        }
    };

    let _ = osc.connect_with_audio_node(&gain);
    let _ = gain.connect_with_audio_node(&ctx.destination());
    let _ = osc.start_with_when(now);
    let _ = osc.stop_with_when(now + stop_at);
}

/// Plays a subtle native Web Audio API micro-interaction tone using a singleton AudioContext.
pub fn play_sound(effect: SoundEffect, enabled: bool) {
    if !enabled {
        return;
    }

    let Some(ctx) = acquire_audio_context() else {
        return;
    };

    if ctx.state() == AudioContextState::Suspended {
        if let Ok(promise) = ctx.resume() {
            spawn_local(async move {
                if JsFuture::from(promise).await.is_ok()
                    && ctx.state() == AudioContextState::Running
                {
                    schedule_tone(&ctx, effect);
                }
            });
        }
        return;
    }

    schedule_tone(&ctx, effect);
}
