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
        ("Cross-System Correlation", "blue", "Joins Jira, GitHub PR diffs, Slack threads, and Confluence ADRs in real time."),
        ("Blast-Radius Topology", "purple", "Visualizes Tier-0 service dependencies before a single canary pod rolls out."),
        ("ADR Drift Guard", "orange", "Flags configuration mismatches against ratified Architecture Decision Records."),
        ("What-If Sandbox", "green", "Simulates readiness gate impact before committing production mutations."),
        ("4-Step AI Trace", "teal", "Auditable reasoning pipeline with zero black-box recommendations."),
        ("Rust / Wasm Core", "indigo", "Compiled to native WebAssembly for deterministic, sub-millisecond UI updates."),
    ];

    let pipeline = [
        ("01", "Ingest", "PRs, ADRs, Jira, Traces"),
        ("02", "Correlate", "Cross-system entity graph"),
        ("03", "Simulate", "What-if readiness delta"),
        ("04", "Attest", "CAB gate verification"),
        ("05", "Execute", "Audited REST mutations"),
    ];

    view! {
        <div style="min-height:100vh;background:var(--bg);color:var(--label);">
            // Floating Liquid Glass top bar
            <header style="position:sticky;top:12px;z-index:30;padding:0 16px;">
                <div
                    class="apple-glass"
                    style="max-width:1120px;margin:0 auto;border-radius:999px;padding:10px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;"
                >
                    <div style="display:flex;align-items:center;gap:10px;">
                        <span class="brand-icon" style="width:28px;height:28px;border-radius:8px;font-size:13px;">"S"</span>
                        <span style="font-size:15px;font-weight:700;letter-spacing:-0.015em;">"SENTINEL"</span>
                        <span class="badge badge-neutral" style="font-size:10.5px;">"Rust + Wasm"</span>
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
                            {move || if sound_enabled.get() { "Sound: On" } else { "Sound: Off" }}
                        </button>
                        <button
                            class="btn btn-primary btn-pill"
                            on:click=move |_| {
                                play_sound(SoundEffect::Success, sound_enabled.get());
                                on_enter_cockpit.run(());
                            }
                        >
                            "Launch Cockpit"
                        </button>
                    </div>
                </div>
            </header>

            <main style="max-width:1120px;margin:0 auto;padding:48px 20px 80px;">
                // Hero Section
                <section class="anim-enter" style="text-align:center;max-width:780px;margin:0 auto;">
                    <div class="badge badge-blue" style="margin-bottom:16px;">
                        "ATLAS Release 2.8.0 • Autonomous Governance"
                    </div>
                    <h1 class="t-hero" style="margin:0;">
                        "Ship with certainty."
                        <br />
                        <span style="color:var(--label-secondary);">"Zero blind spots."</span>
                    </h1>
                    <p
                        style="margin:18px auto 0;max-width:600px;font-size:17px;line-height:1.55;color:var(--label-secondary);"
                    >
                        "SENTINEL correlates engineering pull requests, architecture decisions, and live runtime telemetry into a single Apple-grade release command center—compiled natively to WebAssembly."
                    </p>
                    <div style="margin-top:26px;display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
                        <button
                            class="btn btn-primary btn-pill"
                            style="padding:11px 22px;font-size:15px;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Success, sound_enabled.get());
                                on_enter_cockpit.run(());
                            }
                        >
                            "Enter Command Center →"
                        </button>
                        <a
                            href="#simulator"
                            class="btn btn-secondary btn-pill"
                            style="padding:11px 22px;font-size:15px;text-decoration:none;"
                        >
                            "Try Gate Simulator"
                        </a>
                    </div>
                </section>

                // Interactive Release Gate Simulator
                <section id="simulator" class="apple-card anim-enter anim-delay-1" style="margin-top:44px;padding:26px;">
                    <div class="grid-split" style="align-items:center;">
                        <div>
                            <div class="t-eyebrow">"Interactive Readiness Gate"</div>
                            <h2 class="t-title-2" style="margin-top:6px;">
                                "Simulate blocker remediation live"
                            </h2>
                            <p class="t-sub" style="margin-top:8px;line-height:1.5;">
                                "Toggle proposed fixes below to watch SENTINEL recompute Release 2.8.0's readiness index in real time."
                            </p>

                            <div class="apple-list" style="margin-top:18px;">
                                <div class="apple-list-row">
                                    <div>
                                        <div style="font-size:14px;font-weight:600;">"Clamp Auth Refresh TTL (AUTH-104)"</div>
                                        <div class="t-sub">"+14 pts • Resolves ADR-014 conflict"</div>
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
                                        <div style="font-size:14px;font-weight:600;">"Durable Postgres Idempotency (PAY-209)"</div>
                                        <div class="t-sub">"+11 pts • Aligns 72h Stripe SLA"</div>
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
                                        <div style="font-size:14px;font-weight:600;">"Inject Canary Header in CI (QA-88)"</div>
                                        <div class="t-sub">"+6 pts • Verifies v2.8 routing"</div>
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
                            <div style="margin-top:14px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
                                <span class="badge badge-neutral">"Baseline: 61%"</span>
                                <span class="badge badge-blue">
                                    {move || format!("Simulated: {}%", sim_score.get())}
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                // Capabilities Bento Grid
                <section style="margin-top:52px;">
                    <div class="scroll-reveal" style="margin-bottom:18px;">
                        <div class="t-eyebrow">"Capabilities"</div>
                        <h2 class="t-title-2" style="margin-top:4px;">"Built with Apple HIG precision"</h2>
                    </div>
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
                                    <div
                                        class="apple-list-row-icon"
                                        style=format!("width:34px;height:34px;border-radius:9px;margin-bottom:12px;background:{};", bg)
                                    >
                                        "◆"
                                    </div>
                                    <h3 class="t-headline">{title}</h3>
                                    <p class="t-sub" style="margin-top:6px;line-height:1.5;">{desc}</p>
                                </div>
                            }
                        }).collect_view()}
                    </div>
                </section>

                // 5-Step Core Paradigm Pipeline
                <section class="apple-card scroll-reveal" style="margin-top:40px;">
                    <div class="t-eyebrow">"Core Paradigm"</div>
                    <h2 class="t-title-2" style="margin-top:4px;margin-bottom:16px;">"From signal noise to audited release"</h2>
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;">
                        {pipeline.into_iter().map(|(step, name, detail)| {
                            view! {
                                <div style="padding:14px;border-radius:12px;background:var(--bg-grouped);border:1px solid var(--border-subtle);">
                                    <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:var(--accent);">{step}</div>
                                    <div style="font-size:15px;font-weight:600;margin-top:4px;">{name}</div>
                                    <div class="t-sub" style="margin-top:4px;">{detail}</div>
                                </div>
                            }
                        }).collect_view()}
                    </div>
                </section>
            </main>
        </div>
    }
}
