use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::components::ReadinessGauge;

#[component]
pub fn LandingPage(
    on_enter_cockpit: Callback<()>,
    sound_enabled: ReadSignal<bool>,
    set_sound_enabled: WriteSignal<bool>,
) -> impl IntoView {
    let (auth_fixed, set_auth_fixed) = signal(false);
    let (billing_fixed, set_billing_fixed) = signal(false);
    let (canary_fixed, set_canary_fixed) = signal(false);

    let sim_score = Signal::derive(move || {
        let mut s = 61;
        if auth_fixed.get() {
            s += 14;
        }
        if billing_fixed.get() {
            s += 11;
        }
        if canary_fixed.get() {
            s += 6;
        }
        s
    });

    let capabilities = vec![
        ("Signal Correlation", "blue", "Jira · GitHub · ADRs"),
        ("Blast Radius", "purple", "Tier-0 dependency map"),
        ("ADR Guard", "orange", "Policy drift detection"),
        ("What-If Gate", "green", "Live delta simulation"),
        ("AI Trace", "teal", "4-step root cause"),
        ("Rust / Wasm", "indigo", "Native speed"),
    ];

    let pipeline = [
        ("01", "Ingest"),
        ("02", "Correlate"),
        ("03", "Simulate"),
        ("04", "Attest"),
        ("05", "Execute"),
    ];

    view! {
        <div style="min-height:100vh;background:var(--bg);color:var(--label);">
            <header style="position:sticky;top:12px;z-index:30;padding:0 16px;">
                <div
                    class="apple-glass"
                    style="max-width:1040px;margin:0 auto;border-radius:999px;padding:10px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;"
                >
                    <div style="display:flex;align-items:center;gap:10px;">
                        <span class="brand-icon" style="width:28px;height:28px;border-radius:8px;font-size:13px;">"S"</span>
                        <span style="font-size:15px;font-weight:700;letter-spacing:-0.015em;">"SENTINEL"</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <button
                            class="btn btn-ghost"
                            on:click=move |_| {
                                let next = !sound_enabled.get();
                                set_sound_enabled.set(next);
                                play_sound(SoundEffect::Toggle, next);
                            }
                        >
                            {move || if sound_enabled.get() { "Audio On" } else { "Audio Off" }}
                        </button>
                        <button
                            class="btn btn-primary btn-pill"
                            on:click=move |_| {
                                play_sound(SoundEffect::Success, sound_enabled.get());
                                on_enter_cockpit.run(());
                            }
                        >
                            "Open Cockpit"
                        </button>
                    </div>
                </div>
            </header>

            <main style="max-width:1040px;margin:0 auto;padding:64px 20px 80px;">
                // Minimal Hero
                <section class="anim-enter" style="text-align:center;max-width:680px;margin:0 auto;">
                    <span class="badge badge-blue" style="margin-bottom:16px;">"Release 2.8.0"</span>
                    <h1 class="t-hero" style="margin:0;">
                        "Ship with certainty."
                        <br />
                        <span style="color:var(--label-secondary);">"Zero blind spots."</span>
                    </h1>
                    <div style="margin-top:28px;display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
                        <button
                            class="btn btn-primary btn-pill"
                            style="padding:11px 24px;font-size:15px;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Success, sound_enabled.get());
                                on_enter_cockpit.run(());
                            }
                        >
                            "Enter Cockpit →"
                        </button>
                        <a
                            href="#simulator"
                            class="btn btn-secondary btn-pill"
                            style="padding:11px 24px;font-size:15px;text-decoration:none;"
                        >
                            "Gate Simulator"
                        </a>
                    </div>
                </section>

                // Interactive Release Gate Simulator
                <section id="simulator" class="apple-card anim-enter anim-delay-1" style="margin-top:52px;padding:24px;">
                    <div class="grid-split" style="align-items:center;">
                        <div>
                            <h2 class="t-title-2">"Readiness Gate"</h2>

                            <div class="apple-list" style="margin-top:16px;">
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:14px;font-weight:600;">"Auth TTL ≤ 24h"</div>
                                        <div class="t-sub">"AUTH-104 · +14"</div>
                                    </div>
                                    <button
                                        class="apple-switch"
                                        class:on=move || auth_fixed.get()
                                        aria-label="Toggle Auth Refresh TTL fix"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Toggle, sound_enabled.get());
                                            set_auth_fixed.update(|v| *v = !*v);
                                        }
                                    ></button>
                                </div>
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:14px;font-weight:600;">"Postgres Idempotency"</div>
                                        <div class="t-sub">"PAY-209 · +11"</div>
                                    </div>
                                    <button
                                        class="apple-switch"
                                        class:on=move || billing_fixed.get()
                                        aria-label="Toggle Billing Idempotency fix"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Toggle, sound_enabled.get());
                                            set_billing_fixed.update(|v| *v = !*v);
                                        }
                                    ></button>
                                </div>
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:14px;font-weight:600;">"Canary Header"</div>
                                        <div class="t-sub">"QA-88 · +6"</div>
                                    </div>
                                    <button
                                        class="apple-switch"
                                        class:on=move || canary_fixed.get()
                                        aria-label="Toggle Canary Header fix"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Toggle, sound_enabled.get());
                                            set_canary_fixed.update(|v| *v = !*v);
                                        }
                                    ></button>
                                </div>
                            </div>
                        </div>

                        <div class="apple-card" style="background:var(--bg-grouped);text-align:center;">
                            <ReadinessGauge score=sim_score />
                            <div style="margin-top:12px;display:flex;justify-content:center;gap:8px;">
                                <span class="badge badge-neutral">"Base 61%"</span>
                                <span class="badge badge-blue">
                                    {move || format!("Live {}%", sim_score.get())}
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                // Minimal Capabilities Bento
                <section style="margin-top:44px;">
                    <div class="grid-3">
                        {capabilities.into_iter().map(|(title, tone, desc)| {
                            let bg = match tone {
                                "blue" => "var(--accent)",
                                "purple" => "var(--purple)",
                                "orange" => "var(--orange)",
                                "green" => "var(--green)",
                                "teal" => "var(--teal)",
                                _ => "var(--indigo)",
                            };
                            view! {
                                <div class="apple-card anim-hover-lift scroll-reveal">
                                    <div style="display:flex;align-items:center;gap:12px;">
                                        <div
                                            class="apple-list-row-icon"
                                            style=format!("width:32px;height:32px;border-radius:9px;background:{};", bg)
                                        >
                                            "◆"
                                        </div>
                                        <div>
                                            <h3 class="t-headline">{title}</h3>
                                            <div class="t-sub">{desc}</div>
                                        </div>
                                    </div>
                                </div>
                            }
                        }).collect_view()}
                    </div>
                </section>

                // Minimal Pipeline
                <section class="apple-card scroll-reveal" style="margin-top:32px;">
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;">
                        {pipeline.into_iter().map(|(step, name)| {
                            view! {
                                <div style="padding:12px 14px;border-radius:12px;background:var(--bg-grouped);border:1px solid var(--border-subtle);display:flex;align-items:center;gap:10px;">
                                    <span style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:var(--accent);">{step}</span>
                                    <span style="font-size:14px;font-weight:600;">{name}</span>
                                </div>
                            }
                        }).collect_view()}
                    </div>
                </section>
            </main>
        </div>
    }
}
