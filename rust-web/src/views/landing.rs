use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::components::ReadinessGauge;
use crate::data::ScreenId;
use crate::icons::{IconKind, LineIcon};

#[component]
pub fn LandingPage(
    on_enter_cockpit: Callback<ScreenId>,
    sound_enabled: ReadSignal<bool>,
    set_sound_enabled: WriteSignal<bool>,
) -> impl IntoView {
    let (auth_fixed, set_auth_fixed) = signal(false);
    let (billing_fixed, set_billing_fixed) = signal(false);
    let (canary_fixed, set_canary_fixed) = signal(false);
    let (active_node, set_active_node) = signal("auth".to_string());
    let (active_step, set_active_step) = signal(0usize);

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

    let pipeline = [
        ("01", "Ingest", "PR #482 · Jira · ADR-014", ScreenId::Overview),
        ("02", "Correlate", "4 active release blockers", ScreenId::Risks),
        ("03", "Map", "6-node blast radius", ScreenId::Graph),
        ("04", "Simulate", "What-if readiness gate", ScreenId::Readiness),
        ("05", "Execute", "Audited mutations", ScreenId::Actions),
    ];

    let mini_nodes = [
        ("edge", 44, 60, "Edge"),
        ("auth", 244, 34, "Auth"),
        ("billing", 244, 86, "Billing"),
        ("release", 446, 60, "2.8.0"),
    ]
    .into_iter()
    .map(|(id, cx, cy, label)| {
        let id_str = id.to_string();
        let id_cmp = id_str.clone();
        let is_bad = id == "auth" || id == "billing";
        let rx = cx - 38;
        let ry = cy - 16;
        let ty = cy + 4;
        view! {
            <g style="cursor:pointer;" on:click={move |_| {
                play_sound(SoundEffect::Click, sound_enabled.get());
                set_active_node.set(id_str.clone());
            }}>
                <rect
                    x=rx
                    y=ry
                    width="76"
                    height="32"
                    rx="8"
                    fill="var(--bg-cell)"
                    stroke={move || if active_node.get() == id_cmp { "var(--accent)" } else if is_bad { "var(--red)" } else { "var(--separator-strong)" }}
                    stroke-width="1.5"
                />
                <text x=cx y=ty text-anchor="middle" style="font-size:11px;font-weight:500;fill:var(--label);">{label}</text>
            </g>
        }
    })
    .collect_view();

    view! {
        <div style="min-height:100vh;background:var(--bg);color:var(--label);">
            <div class="scroll-progress" aria-hidden="true"></div>

            // Floating Liquid Glass Navigation Bar
            <header style="position:sticky;top:12px;z-index:40;padding:0 16px;">
                <div
                    class="apple-glass"
                    style="max-width:1120px;margin:0 auto;border-radius:var(--r-pill);padding:6px 8px 6px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;"
                >
                    <div style="display:flex;align-items:center;gap:10px;">
                        <span class="brand-mark">
                            <LineIcon kind=IconKind::Mark />
                        </span>
                        <span style="font-size:15px;font-weight:600;letter-spacing:-0.01em;">"SENTINEL"</span>
                        <span class="t-meta mono" style="display:inline-flex;align-items:center;gap:5px;">
                            <span class="status-dot" style="background:var(--green);"></span>
                            "2.8.0"
                        </span>
                    </div>

                    <div class="apple-segmented" role="group" aria-label="Surface mode">
                        <button
                            attr:aria-pressed="true"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                            }
                        >
                            "Overview"
                        </button>
                        <button
                            attr:aria-pressed="false"
                            on:click=move |_| {
                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                on_enter_cockpit.run(ScreenId::Overview);
                            }
                        >
                            "Cockpit"
                        </button>
                    </div>

                    <div style="display:flex;align-items:center;gap:6px;">
                        <button
                            class="icon-btn"
                            aria-label="Toggle audio"
                            on:click=move |_| {
                                let next = !sound_enabled.get();
                                set_sound_enabled.set(next);
                                play_sound(SoundEffect::Toggle, next);
                            }
                        >
                            <Show
                                when=move || sound_enabled.get()
                                fallback=|| view! { <LineIcon kind=IconKind::VolumeOff /> }
                            >
                                <LineIcon kind=IconKind::VolumeOn />
                            </Show>
                        </button>
                        <button
                            class="btn btn-primary"
                            style="border-radius:var(--r-pill);padding:0 16px;"
                            on:click=move |_| {
                                play_sound(SoundEffect::Success, sound_enabled.get());
                                on_enter_cockpit.run(ScreenId::Overview);
                            }
                        >
                            <span>"Launch"</span>
                            <LineIcon kind=IconKind::ArrowRight />
                        </button>
                    </div>
                </div>
            </header>

            <main style="max-width:1120px;margin:0 auto;padding:56px 24px 96px;">
                // Asymmetric First-Screen Composition: Calm Headline + Live Gate Instrument
                <section class="grid-hero anim-enter">
                    <div>
                        <h1 class="t-hero">
                            "Release"
                            <br />
                            "certainty"
                        </h1>
                        <p class="t-sub" style="margin-top:16px;font-size:17px;color:var(--label-2);">
                            "Zero drift before ship"
                        </p>

                        <div style="margin-top:28px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                            <button
                                class="btn btn-primary btn-pill"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                <span>"Open cockpit"</span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                            <a
                                href="#gate"
                                class="btn btn-secondary btn-pill"
                                on:click=move |_| play_sound(SoundEffect::Click, sound_enabled.get())
                            >
                                "Simulate gate"
                            </a>
                        </div>

                        <div style="margin-top:40px;display:flex;gap:28px;flex-wrap:wrap;padding-top:20px;border-top:0.5px solid var(--separator);">
                            <div>
                                <div class="t-stat tabular">"4"</div>
                                <div class="t-meta" style="margin-top:4px;">"Blockers"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">"6"</div>
                                <div class="t-meta" style="margin-top:4px;">"Tier-0 nodes"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">"2"</div>
                                <div class="t-meta" style="margin-top:4px;">"ADR drifts"</div>
                            </div>
                        </div>
                    </div>

                    // Craft Moment: Precision Release Gate Instrument
                    <div id="gate" class="apple-card anim-enter anim-delay-1" style="padding:24px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                            <span class="t-headline">"Release 2.8.0"</span>
                            <span class="t-meta mono tabular">
                                {move || format!("Base 61% -> {}%", sim_score.get())}
                            </span>
                        </div>

                        <div style="padding:12px 0 16px;">
                            <ReadinessGauge score=sim_score />
                        </div>

                        <div class="apple-list" style="background:var(--bg-grouped);">
                            <div class="apple-list-row">
                                <div>
                                    <div style="font-size:13.5px;font-weight:500;">"Auth TTL 24h"</div>
                                    <div class="t-meta mono">"AUTH-104"</div>
                                </div>
                                <div style="display:flex;align-items:center;gap:12px;">
                                    <span class="t-meta mono tabular" style="color:var(--green-text);">"+14%"</span>
                                    <button
                                        class="apple-switch"
                                        role="switch"
                                        attr:aria-checked=move || auth_fixed.get().to_string()
                                        aria-label="Auth TTL 24h"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Toggle, sound_enabled.get());
                                            set_auth_fixed.update(|v| *v = !*v);
                                        }
                                    ></button>
                                </div>
                            </div>

                            <div class="apple-list-row">
                                <div>
                                    <div style="font-size:13.5px;font-weight:500;">"Postgres idempotency"</div>
                                    <div class="t-meta mono">"PAY-209"</div>
                                </div>
                                <div style="display:flex;align-items:center;gap:12px;">
                                    <span class="t-meta mono tabular" style="color:var(--green-text);">"+11%"</span>
                                    <button
                                        class="apple-switch"
                                        role="switch"
                                        attr:aria-checked=move || billing_fixed.get().to_string()
                                        aria-label="Postgres idempotency"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Toggle, sound_enabled.get());
                                            set_billing_fixed.update(|v| *v = !*v);
                                        }
                                    ></button>
                                </div>
                            </div>

                            <div class="apple-list-row">
                                <div>
                                    <div style="font-size:13.5px;font-weight:500;">"Canary header"</div>
                                    <div class="t-meta mono">"QA-88"</div>
                                </div>
                                <div style="display:flex;align-items:center;gap:12px;">
                                    <span class="t-meta mono tabular" style="color:var(--green-text);">"+6%"</span>
                                    <button
                                        class="apple-switch"
                                        role="switch"
                                        attr:aria-checked=move || canary_fixed.get().to_string()
                                        aria-label="Canary header"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Toggle, sound_enabled.get());
                                            set_canary_fixed.update(|v| *v = !*v);
                                        }
                                    ></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                // Scroll-Driven Asymmetric Telemetry Strip
                <section class="grid-asymmetric scroll-reveal" style="margin-top:48px;">
                    // Wide Card: Interactive Mini Topology
                    <div class="apple-card interactive-card">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                            <span class="t-headline">"Blast radius"</span>
                            <button
                                class="btn btn-ghost"
                                style="height:28px;padding:0 8px;font-size:12px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Graph);
                                }
                            >
                                <span>"Inspect"</span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                        </div>

                        <svg viewBox="0 0 520 120" style="width:100%;height:auto;background:var(--bg-grouped);border-radius:var(--r-md);border:0.5px solid var(--separator);">
                            <line x1="78" y1="60" x2="210" y2="34" stroke="var(--red)" stroke-width="1.5" stroke-dasharray="5 3" class="edge-critical" />
                            <line x1="78" y1="60" x2="210" y2="86" stroke="var(--red)" stroke-width="1.5" stroke-dasharray="5 3" class="edge-critical" />
                            <line x1="280" y1="34" x2="405" y2="60" stroke="var(--separator-strong)" stroke-width="1.5" />
                            <line x1="280" y1="86" x2="405" y2="60" stroke="var(--separator-strong)" stroke-width="1.5" />
                            {mini_nodes}
                        </svg>

                        <div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;">
                            <span class="t-meta mono">
                                {move || match active_node.get().as_str() {
                                    "auth" => "Auth · AUTH-104 (TTL 168h)",
                                    "billing" => "Billing · PAY-209 (TTL 15m)",
                                    "edge" => "API Edge · CORE-312",
                                    _ => "Release 2.8.0 · Hold",
                                }}
                            </span>
                            <span class="status-dot" style="background:var(--red);"></span>
                        </div>
                    </div>

                    // Compact Stat Card 1: ADR Drift
                    <button
                        class="apple-card interactive-card"
                        style="text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;"
                        on:click=move |_| {
                            play_sound(SoundEffect::Tab, sound_enabled.get());
                            on_enter_cockpit.run(ScreenId::Decisions);
                        }
                    >
                        <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                            <span class="t-headline">"ADR-014"</span>
                            <span class="badge badge-red">"Drift"</span>
                        </div>
                        <div style="margin-top:20px;">
                            <div class="t-stat tabular">"168h"</div>
                            <div class="t-meta" style="margin-top:4px;">"vs 24h ceiling"</div>
                        </div>
                    </button>

                    // Compact Stat Card 2: Decision Audit
                    <button
                        class="apple-card interactive-card"
                        style="text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;"
                        on:click=move |_| {
                            play_sound(SoundEffect::Tab, sound_enabled.get());
                            on_enter_cockpit.run(ScreenId::Actions);
                        }
                    >
                        <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                            <span class="t-headline">"Staged fixes"</span>
                            <span class="badge badge-blue">"4"</span>
                        </div>
                        <div style="margin-top:20px;">
                            <div class="t-stat tabular">"+36%"</div>
                            <div class="t-meta" style="margin-top:4px;">"projected delta"</div>
                        </div>
                    </button>
                </section>

                // Interactive 5-Step Flow Selector Rail
                <section class="apple-card scroll-reveal" style="margin-top:24px;padding:16px;">
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
                        {pipeline.into_iter().enumerate().map(|(idx, (step, name, detail, route))| {
                            let is_sel = move || active_step.get() == idx;
                            view! {
                                <button
                                    style="text-align:left;padding:12px 14px;border-radius:var(--r-md);border:0.5px solid var(--separator);cursor:pointer;transition:background var(--dur-fast) var(--ease), border-color var(--dur-fast) var(--ease);"
                                    style:background=move || if is_sel() { "var(--bg-raised)" } else { "var(--bg-grouped)" }
                                    style:border-color=move || if is_sel() { "var(--accent)" } else { "var(--separator)" }
                                    on:mouseenter=move |_| set_active_step.set(idx)
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                        on_enter_cockpit.run(route);
                                    }
                                >
                                    <div style="display:flex;align-items:center;justify-content:space-between;">
                                        <span class="t-meta mono">{step}</span>
                                        <LineIcon kind=IconKind::ArrowRight />
                                    </div>
                                    <div style="font-size:14px;font-weight:500;color:var(--label);margin-top:6px;">{name}</div>
                                    <div class="t-meta" style="margin-top:2px;">{detail}</div>
                                </button>
                            }
                        }).collect_view()}
                    </div>
                </section>
            </main>
        </div>
    }
}
