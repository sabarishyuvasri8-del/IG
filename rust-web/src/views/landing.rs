use leptos::prelude::*;

use crate::audio::{play_sound, SoundEffect};
use crate::components::{EmptyState, ReadinessGauge};
use crate::data::{
    ArchDecision, GraphEdge, GraphNode, RecommendedAction, RiskItem, ScreenId,
};
use crate::icons::{IconKind, LineIcon};
use crate::mcp::McpStatus;
use crate::scene::{dispose_scene, mount_scene, update_scene};

/// Extracts the first `(value_in_minutes, original_token)` from strings like `"<= 24h"` or `"15m"`.
fn parse_duration_minutes(text: &str) -> Option<(f64, String)> {
    let bytes = text.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i].is_ascii_digit() {
            let start = i;
            while i < bytes.len() && (bytes[i].is_ascii_digit() || bytes[i] == b'.') {
                i += 1;
            }
            if i < bytes.len() {
                let unit = bytes[i] as char;
                if matches!(unit, 'h' | 'm') {
                    let after_ok = i + 1 >= bytes.len() || !bytes[i + 1].is_ascii_alphabetic();
                    if after_ok {
                        if let Ok(num) = text[start..i].parse::<f64>() {
                            let mult = if unit == 'h' { 60.0 } else { 1.0 };
                            return Some((num * mult, text[start..=i].to_string()));
                        }
                    }
                }
            }
        }
        i += 1;
    }
    None
}

/// Computes a safe comparison bar spec `(policy_pct, actual_pct, caption)` when both sides share time units.
fn compute_drift_ratio(policy: &str, actual: &str) -> Option<(f64, f64, String)> {
    let (p_min, p_tok) = parse_duration_minutes(policy)?;
    let (a_min, a_tok) = parse_duration_minutes(actual)?;
    if p_min <= 0.0 || a_min <= 0.0 {
        return None;
    }
    let max_v = p_min.max(a_min);
    let p_pct = (p_min / max_v).clamp(0.04, 1.0);
    let a_pct = (a_min / max_v).clamp(0.04, 1.0);
    let caption = if a_min > p_min {
        let ratio = a_min / p_min;
        if ratio >= 1.95 {
            format!("{a_tok} actual vs {p_tok} ceiling ({:.0}× over)", ratio)
        } else {
            format!("{a_tok} actual vs {p_tok} ceiling")
        }
    } else if a_min < p_min {
        format!("{a_tok} actual vs {p_tok} minimum")
    } else {
        format!("{a_tok} matches {p_tok} policy")
    };
    Some((p_pct, a_pct, caption))
}

fn mini_glyph(kind: &'static str) -> impl IntoView {
    let d = match kind {
        "pr" => "M4 3v10M4 4.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm0 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm8-7a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM12 7.5c0 3.5-8 2.5-8 6",
        "jira" => "M3 4.5h10v7H3v-7Zm3 0v7M3 8h3",
        "adr" => "M8 2 13 4v4c0 3-2.2 5-5 6-2.8-1-5-3-5-6V4l5-2Zm-2 6 1.5 1.5L10.5 6.5",
        "trace" => "M2 8h2.5l1.6-4.2L9 12.2 10.8 8H14",
        "users" => "M5.5 7.5a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM11 7.2a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM2 13c.4-2.2 1.8-3.4 3.5-3.4S8.6 10.8 9 13m1-2.8c1.6 0 2.8.9 3.3 2.8",
        "shield" => "M8 1.8 13.2 4v4.1c0 3-2.3 5.1-5.2 6.1-2.9-1-5.2-3.1-5.2-6.1V4L8 1.8Z",
        _ => "M2.5 8h3l1.5-3.5L9.5 11 11 8h2.5",
    };
    view! {
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
                d=d
                stroke="currentColor"
                stroke-width="1.4"
                stroke-linecap="round"
                stroke-linejoin="round"
            />
        </svg>
    }
}

#[component]
pub fn LandingPage(
    release_name: ReadSignal<String>,
    base_score: ReadSignal<i32>,
    risks: ReadSignal<Vec<RiskItem>>,
    nodes: ReadSignal<Vec<GraphNode>>,
    edges: ReadSignal<Vec<GraphEdge>>,
    decisions: ReadSignal<Vec<ArchDecision>>,
    actions: ReadSignal<Vec<RecommendedAction>>,
    mcp_status: ReadSignal<McpStatus>,
    on_open_mcp: Callback<()>,
    on_enter_cockpit: Callback<ScreenId>,
    on_select_risk: Callback<String>,
    on_trace_risk: Callback<String>,
    on_request_approve: Callback<RecommendedAction>,
    on_open_cmd: Callback<()>,
    what_if_ids: ReadSignal<Vec<String>>,
    set_what_if_ids: WriteSignal<Vec<String>>,
    completed_action_ids: ReadSignal<Vec<String>>,
    projected_score: Signal<i32>,
    sound_enabled: ReadSignal<bool>,
    on_toggle_sound: Callback<()>,
    is_light: Signal<bool>,
    on_toggle_theme: Callback<()>,
    on_reset: Callback<()>,
) -> impl IntoView {
    let init_nodes = nodes.get_untracked();
    let init_node = init_nodes
        .get(1)
        .or_else(|| init_nodes.first())
        .map(|n| n.id.clone())
        .unwrap_or_default();
    let (active_node, set_active_node) = signal(init_node);
    let (active_step, set_active_step) = signal(0usize);

    let init_decs = decisions.get_untracked();
    let init_adr = init_decs.first().map(|d| d.id.clone()).unwrap_or_default();
    let (active_adr_id, set_active_adr_id) = signal(init_adr);

    // Mount Three.js GLSL Particle Distillation field once; dispose cleanly on exit to Cockpit
    let mounted_once = StoredValue::new(false);
    Effect::new(move |_| {
        let score = projected_score.get();
        let mut resolved = completed_action_ids.get();
        let sim = what_if_ids.get();
        for r in risks.get() {
            if sim.contains(&r.id) && !resolved.contains(&r.action_id) {
                resolved.push(r.action_id);
            }
        }
        let node = active_node.get();
        let step = active_step.get();
        if !mounted_once.get_value() {
            mounted_once.set_value(true);
            mount_scene("sentinel-3d-canvas", score, &resolved, &node, step);
        } else {
            update_scene(score, &resolved, &node, step);
        }
    });

    // Guard stale selections when MCP snapshot replaces domain data
    Effect::new(move |_| {
        let all = nodes.get();
        let cur = active_node.get_untracked();
        if !all.is_empty() && !all.iter().any(|n| n.id == cur) {
            set_active_node.set(all[0].id.clone());
        }
    });
    Effect::new(move |_| {
        let all = decisions.get();
        let cur = active_adr_id.get_untracked();
        if !all.is_empty() && !all.iter().any(|d| d.id == cur) {
            set_active_adr_id.set(all[0].id.clone());
        }
    });

    on_cleanup(move || {
        dispose_scene();
    });

    // Derived live metrics (all update dynamically when MCP connects or switches flip)
    let active_blocker_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        let sim = what_if_ids.get();
        risks
            .get()
            .iter()
            .filter(|r| !done.contains(&r.action_id) && !sim.contains(&r.id))
            .count()
    });

    let open_uncompleted_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        risks.get().iter().filter(|r| !done.contains(&r.action_id)).count()
    });

    let adr_drift_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        let sim = what_if_ids.get();
        decisions
            .get()
            .iter()
            .filter(|d| !done.contains(&d.action_id) && !sim.contains(&d.risk_id))
            .count()
    });

    let pr_conflict_count = Signal::derive(move || {
        let done = completed_action_ids.get();
        let sim = what_if_ids.get();
        risks
            .get()
            .iter()
            .filter(|r| {
                !done.contains(&r.action_id)
                    && !sim.contains(&r.id)
                    && (r.source_a.contains("PR #")
                        || r.source_b.contains("PR #")
                        || r.source_a.contains("deploy.yml")
                        || r.source_a.contains("toml")
                        || r.source_b.contains("schema"))
            })
            .count()
    });

    let max_reachable_score = Signal::derive(move || {
        let total_pts: i32 = actions.get().iter().map(|a| a.points).sum();
        (base_score.get() + total_pts).clamp(0, 100)
    });

    let is_mcp_connected = Signal::derive(move || matches!(mcp_status.get(), McpStatus::Connected { .. }));

    let toggle_sim = move |risk_id: String| {
        play_sound(SoundEffect::Toggle, sound_enabled.get());
        set_what_if_ids.update(|list| {
            if let Some(pos) = list.iter().position(|x| x == &risk_id) {
                list.remove(pos);
            } else {
                list.push(risk_id);
            }
        });
    };

    let verdict_tone = Signal::derive(move || {
        let s = projected_score.get();
        if s >= 85 {
            "green"
        } else if s >= 70 {
            "orange"
        } else {
            "red"
        }
    });

    let verdict_label = Signal::derive(move || {
        let s = projected_score.get();
        if s >= 85 {
            "Pass"
        } else if s >= 70 {
            "Conditional"
        } else {
            "Hold"
        }
    });

    let pipeline = [
        (
            "01",
            "Connect",
            "Code, tickets & rules",
            "Reads pull requests, Jira blockers, written team rules, and live service health in one read-only view.",
            "Read-only",
            ScreenId::Overview,
        ),
        (
            "02",
            "Catch",
            "Spot mismatches",
            "Flags every conflict between a code change and an approved policy or open ticket, ranked by real launch risk.",
            "Ranked by risk",
            ScreenId::Risks,
        ),
        (
            "03",
            "Trace",
            "Impact on services",
            "Shows which core customer-facing services—like login or billing—sit behind a risky change before deploy.",
            "Core services",
            ScreenId::Graph,
        ),
        (
            "04",
            "Test",
            "Preview fixes safely",
            "Flip proposed fixes on or off to confirm the release clears 85%—before editing a single config or repo.",
            "No side effects",
            ScreenId::Readiness,
        ),
        (
            "05",
            "Approve",
            "Review & audit",
            "Generates reviewable JSON fix payloads and logs every operator approval with timestamp and target.",
            "Audit trail",
            ScreenId::Actions,
        ),
    ];

    let tools = [
        ("pr", "GitHub", "Code diffs · Synced", ScreenId::Risks),
        ("jira", "Jira", "Blockers · Live", ScreenId::Risks),
        ("adr", "Confluence", "Team rules · Enforced", ScreenId::Decisions),
        ("trace", "Datadog", "Traces & CI · Healthy", ScreenId::Graph),
    ];

    let footer_links = [
        ("Overview", ScreenId::Overview),
        ("Risks", ScreenId::Risks),
        ("Topology", ScreenId::Graph),
        ("Release gate", ScreenId::Readiness),
        ("Trace", ScreenId::Investigator),
        ("Decisions", ScreenId::Decisions),
        ("Actions", ScreenId::Actions),
        ("Settings", ScreenId::Settings),
    ];

    // Helper for node health status respecting completed & simulated fixes
    let effective_node_health = move |node: &GraphNode| -> (&'static str, &'static str) {
        let done = completed_action_ids.get();
        let sim = what_if_ids.get();
        let fixed = node
            .action_id
            .as_ref()
            .is_some_and(|aid| done.contains(aid))
            || node
                .risk_id
                .as_ref()
                .is_some_and(|rid| sim.contains(rid));
        if node.id == "release" {
            let s = projected_score.get();
            return if s >= 85 { ("pass", "Pass") } else { ("hold", "Hold") };
        }
        if fixed && node.action_id.is_some() {
            return ("healthy", "Verified");
        }
        match node.health.as_str() {
            "Blocked" => ("blocked", "Blocked"),
            "Hold" => ("hold", "Hold"),
            "Degraded" => ("degraded", "Degraded"),
            "Warn" => ("warn", "Warn"),
            _ => ("healthy", "Healthy"),
        }
    };

    // Determine if a node is connected to the currently selected active_node
    let is_node_related = move |nid: &str| -> bool {
        let cur = active_node.get();
        if nid == cur {
            return true;
        }
        edges
            .get()
            .iter()
            .any(|e| (e.from == cur && e.to == nid) || (e.to == cur && e.from == nid))
    };

    view! {
        <div class="landing-3d-shell">
            // Full-bleed GLSL Particle Distillation Stage (zero solid 3D model)
            <div class="sentinel-canvas-wrap" aria-hidden="true">
                <canvas id="sentinel-3d-canvas"></canvas>
            </div>
            <div class="sentinel-canvas-scrim" aria-hidden="true"></div>
            <div class="scroll-progress" aria-hidden="true"></div>

            <div class="landing-foreground">
                // Optical Liquid Glass refraction filter (desktop fine-pointer)
                <svg width="0" height="0" style="position:absolute;pointer-events:none;" aria-hidden="true">
                    <defs>
                        <filter id="sentinel-liquid-refract" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
                            <feTurbulence type="fractalNoise" baseFrequency="0.014 0.038" numOctaves="2" seed="7" result="noise" />
                            <feGaussianBlur in="noise" stdDeviation="1.4" result="smoothNoise" />
                            <feDisplacementMap in="SourceGraphic" in2="smoothNoise" scale="11" xChannelSelector="R" yChannelSelector="G" />
                        </filter>
                    </defs>
                </svg>

                // Pure Haze-Free Liquid Glass Floating Navbar (fixed, zero version badge, zero Demo pill)
                <header style="position:fixed;top:12px;left:0;right:0;z-index:50;padding:0 16px;pointer-events:none;">
                    <div class="liquid-glass-nav">
                        <button
                            type="button"
                            class="brand-btn"
                            title="Scroll to top"
                            on:click=move |_| {
                                play_sound(SoundEffect::Click, sound_enabled.get());
                                if let Some(win) = web_sys::window() {
                                    win.scroll_to_with_x_and_y(0.0, 0.0);
                                }
                            }
                        >
                            <span class="brand-mark">
                                <LineIcon kind=IconKind::Mark />
                            </span>
                            <span class="brand-label" style="font-size:15px;font-weight:600;letter-spacing:-0.01em;">"SENTINEL"</span>
                        </button>

                        <div class="apple-segmented nav-seg" role="group" aria-label="Surface mode">
                            <button
                                type="button"
                                aria-pressed="true"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    if let Some(win) = web_sys::window() {
                                        win.scroll_to_with_x_and_y(0.0, 0.0);
                                    }
                                }
                            >
                                "Overview"
                            </button>
                            <button
                                type="button"
                                aria-pressed="false"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                "Cockpit"
                            </button>
                        </div>

                        <div style="display:flex;align-items:center;gap:4px;">
                            <button
                                type="button"
                                class="icon-btn"
                                title="Toggle white/dark theme"
                                aria-label="Toggle theme"
                                on:click=move |_| on_toggle_theme.run(())
                            >
                                <Show
                                    when=move || is_light.get()
                                    fallback=|| view! { <LineIcon kind=IconKind::Sun /> }
                                >
                                    <LineIcon kind=IconKind::Moon />
                                </Show>
                            </button>
                            <button
                                type="button"
                                class="icon-btn"
                                title="Command palette (⌘K)"
                                aria-label="Open command palette"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                    on_open_cmd.run(());
                                }
                            >
                                <LineIcon kind=IconKind::Search />
                            </button>
                            <button
                                type="button"
                                class="icon-btn nav-hide-sm"
                                title="Toggle audio"
                                aria-label="Toggle audio"
                                on:click=move |_| on_toggle_sound.run(())
                            >
                                <Show
                                    when=move || sound_enabled.get()
                                    fallback=|| view! { <LineIcon kind=IconKind::VolumeOff /> }
                                >
                                    <LineIcon kind=IconKind::VolumeOn />
                                </Show>
                            </button>
                            <button
                                type="button"
                                class="btn btn-primary nav-cta"
                                style="border-radius:var(--r-pill);padding:0 16px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                <span>"See demo"</span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                        </div>
                    </div>
                </header>

                <main id="main-content" tabindex="-1" class="landing-main">
                    // =================================================================
                    // HERO: 5-Second Clarity + Interactive Launch Check
                    // =================================================================
                    <section class="hero-centered">
                        <h1 class="hero-wordmark" aria-label="SENTINEL">
                            {["S", "E", "N", "T", "I", "N", "E", "L"]
                                .into_iter()
                                .enumerate()
                                .map(|(i, ch)| {
                                    view! {
                                        <span
                                            class="hero-wordmark-letter"
                                            style={format!("--i:{};", i)}
                                            aria-hidden="true"
                                        >
                                            {ch}
                                        </span>
                                    }
                                })
                                .collect_view()}
                        </h1>

                        <div class="hero-rule" aria-hidden="true"></div>

                        <p class="hero-tagline anim-enter anim-delay-2">
                            "Pre-release checks for software teams. Catch conflicting code, tickets, and rules before deploy — in one Pass / Hold gate."
                        </p>

                        <div class="hero-actions anim-enter anim-delay-3">
                            <button
                                type="button"
                                class="btn btn-primary btn-pill"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Success, sound_enabled.get());
                                    on_open_mcp.run(());
                                }
                            >
                                <span>
                                    {move || if is_mcp_connected.get() { "Manage MCP" } else { "Open MCP server" }}
                                </span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                            <button
                                type="button"
                                class="btn btn-secondary btn-pill"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Overview);
                                }
                            >
                                {move || if is_mcp_connected.get() { "Open cockpit" } else { "See how it works" }}
                            </button>
                        </div>

                        <div class="hero-stats anim-enter anim-delay-4">
                            <div>
                                <div class="t-stat tabular">{move || active_blocker_count.get()}</div>
                                <div class="t-meta" style="margin-top:4px;">"Open blockers"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">{move || nodes.get().len()}</div>
                                <div class="t-meta" style="margin-top:4px;">"Services linked"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">{move || adr_drift_count.get()}</div>
                                <div class="t-meta" style="margin-top:4px;">"Rule conflicts"</div>
                            </div>
                            <div>
                                <div class="t-stat tabular">"85%"</div>
                                <div class="t-meta" style="margin-top:4px;">"Score to ship"</div>
                            </div>
                        </div>

                        // Interactive Launch Check Glass Card (no duplicate top-right %)
                        <div id="gate" class="hero-gate-card anim-enter anim-delay-4">
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
                                <div>
                                    <span class="t-headline">
                                        {move || format!("Release {} · Launch check", release_name.get())}
                                    </span>
                                    <div class="t-meta" style="margin-top:2px;">
                                        {move || {
                                            let s = projected_score.get();
                                            if s >= 85 {
                                                "Clears 85% — ready to ship."
                                            } else if s >= 70 {
                                                "Conditional — flip one more fix to clear 85%."
                                            } else {
                                                "Flip a fix below — watch Hold turn to Pass."
                                            }
                                        }}
                                    </div>
                                </div>
                                <div style="display:flex;align-items:center;gap:6px;">
                                    <Show
                                        when=move || !what_if_ids.get().is_empty() || !completed_action_ids.get().is_empty()
                                        fallback=|| ()
                                    >
                                        <button
                                            type="button"
                                            class="icon-btn"
                                            title="Reset preview"
                                            aria-label="Reset preview"
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Click, sound_enabled.get());
                                                on_reset.run(());
                                            }
                                        >
                                            <LineIcon kind=IconKind::RotateCcw />
                                        </button>
                                    </Show>
                                    <span class=move || {
                                        if projected_score.get() >= 85 { "badge badge-green" } else { "badge badge-neutral" }
                                    }>
                                        {move || {
                                            let s = projected_score.get();
                                            let max_s = max_reachable_score.get();
                                            if s >= max_s {
                                                "Max reached".to_string()
                                            } else {
                                                format!("{s}% → {max_s}% reachable")
                                            }
                                        }}
                                    </span>
                                </div>
                            </div>

                            <div class="hero-gate-grid">
                                <div style="padding:4px 0;">
                                    <ReadinessGauge score=projected_score />
                                </div>

                                <div class="apple-list" style="background:var(--bg-grouped);">
                                    <Show
                                        when={move || !risks.get().is_empty()}
                                        fallback=|| view! {
                                            <EmptyState
                                                title="No open blockers"
                                                description="All tracked checks are passing the release threshold."
                                            />
                                        }
                                    >
                                        <For
                                            each={move || risks.get().into_iter().take(3).collect::<Vec<_>>()}
                                            key=|r| format!("{}|{}|{}|{}|{}|{}", r.id, r.ticket, r.title, r.service, r.impact_delta, r.score)
                                            children=move |risk| {
                                                let rid = risk.id.clone();
                                                let aid = risk.action_id.clone();
                                                let rid_toggle = rid.clone();
                                                let rid_aria = rid.clone();
                                                let aid_aria = aid.clone();
                                                let label_text = risk.title.clone();
                                                let meta_text = format!("{} · {} · +{}%", risk.ticket, risk.service, risk.impact_delta);
                                                view! {
                                                    <div class="apple-list-row" style="padding:10px 12px;gap:12px;">
                                                        <div style="min-width:0;flex:1;">
                                                            <div style="font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{label_text.clone()}</div>
                                                            <div class="t-meta mono">{meta_text}</div>
                                                        </div>
                                                        <Show
                                                            when=move || !completed_action_ids.get().contains(&aid)
                                                            fallback=|| view! { <span class="badge badge-green">"Done"</span> }
                                                        >
                                                            <button
                                                                type="button"
                                                                class="apple-switch"
                                                                role="switch"
                                                                aria-checked={
                                                                    let aid_c = aid_aria.clone();
                                                                    let rid_c = rid_aria.clone();
                                                                    move || {
                                                                        let active = completed_action_ids.get().contains(&aid_c)
                                                                            || what_if_ids.get().contains(&rid_c);
                                                                        active.to_string()
                                                                    }
                                                                }
                                                                aria-label=label_text.clone()
                                                                on:click={
                                                                    let rid_c = rid_toggle.clone();
                                                                    move |_| toggle_sim(rid_c.clone())
                                                                }
                                                            ></button>
                                                        </Show>
                                                    </div>
                                                }
                                            }
                                        />
                                    </Show>
                                </div>
                            </div>
                        </div>
                    </section>

                    // =================================================================
                    // CHAPTER 1 — Signature Visual #1: 4 Signals -> 1 Release Gate
                    // =================================================================
                    <section id="how-it-works" class="landing-chapter scroll-reveal" style="scroll-margin-top:88px;">
                        <div class="chapter-head">
                            <div>
                                <h2>"From scattered tools to one clear call"</h2>
                                <p class="t-sub" style="margin-top:6px;">
                                    "Read-only across what you already use. Nothing changes in production until you approve."
                                </p>
                            </div>
                            <span class="t-meta mono">"4 inputs → 1 verdict"</span>
                        </div>

                        <div class="spatial-card conv-card">
                            <figure style="margin:0;" aria-label="4 release signals converging into 1 release gate verdict">
                                <div class="conv-diagram">
                                    // 4 live source cards
                                    <div class="conv-sources">
                                        <button
                                            type="button"
                                            class="conv-source"
                                            data-state={move || if pr_conflict_count.get() > 0 { "conflict" } else { "pass" }}
                                            on:mouseenter=move |_| set_active_step.set(0)
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                                on_enter_cockpit.run(ScreenId::Risks);
                                            }
                                        >
                                            <span class="conv-icon-well">{mini_glyph("pr")}</span>
                                            <div style="min-width:0;">
                                                <div class="conv-source-title">"Pull requests"</div>
                                                <div class="conv-source-meta">
                                                    {move || {
                                                        let n = pr_conflict_count.get();
                                                        if n == 0 { "Aligned".to_string() } else { format!("{n} flagged") }
                                                    }}
                                                </div>
                                            </div>
                                        </button>

                                        <button
                                            type="button"
                                            class="conv-source"
                                            data-state={move || if active_blocker_count.get() > 0 { "conflict" } else { "pass" }}
                                            on:mouseenter=move |_| set_active_step.set(1)
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                                on_enter_cockpit.run(ScreenId::Risks);
                                            }
                                        >
                                            <span class="conv-icon-well">{mini_glyph("jira")}</span>
                                            <div style="min-width:0;">
                                                <div class="conv-source-title">"Jira blockers"</div>
                                                <div class="conv-source-meta">
                                                    {move || {
                                                        let open = active_blocker_count.get();
                                                        let total = risks.get().len();
                                                        if open == 0 { "All clear".to_string() } else { format!("{open} of {total} open") }
                                                    }}
                                                </div>
                                            </div>
                                        </button>

                                        <button
                                            type="button"
                                            class="conv-source"
                                            data-state={move || if adr_drift_count.get() > 0 { "conflict" } else { "pass" }}
                                            on:mouseenter=move |_| set_active_step.set(1)
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                                on_enter_cockpit.run(ScreenId::Decisions);
                                            }
                                        >
                                            <span class="conv-icon-well">{mini_glyph("adr")}</span>
                                            <div style="min-width:0;">
                                                <div class="conv-source-title">"Team rules"</div>
                                                <div class="conv-source-meta">
                                                    {move || {
                                                        let d = adr_drift_count.get();
                                                        if d == 0 {
                                                            "Policies met".to_string()
                                                        } else if d == 1 {
                                                            "1 rule drift".to_string()
                                                        } else {
                                                            format!("{d} rule drifts")
                                                        }
                                                    }}
                                                </div>
                                            </div>
                                        </button>

                                        <button
                                            type="button"
                                            class="conv-source"
                                            data-state={move || {
                                                let any_bad = nodes.get().iter().any(|n| n.id != "release" && matches!(effective_node_health(n).0, "blocked" | "degraded" | "warn"));
                                                if any_bad { "conflict" } else { "pass" }
                                            }}
                                            on:mouseenter=move |_| set_active_step.set(2)
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                                on_enter_cockpit.run(ScreenId::Graph);
                                            }
                                        >
                                            <span class="conv-icon-well">{mini_glyph("trace")}</span>
                                            <div style="min-width:0;">
                                                <div class="conv-source-title">"Live traces"</div>
                                                <div class="conv-source-meta">
                                                    {move || {
                                                        let total = nodes.get().len();
                                                        if active_blocker_count.get() == 0 { "Nominal".to_string() } else { format!("{total} services") }
                                                    }}
                                                </div>
                                            </div>
                                        </button>
                                    </div>

                                    // Desktop horizontal fan-in SVG (pure geometry, zero text)
                                    <svg class="conv-lines-desktop" viewBox="0 0 72 292" aria-hidden="true">
                                        <path class="conv-track" d="M 0 32 C 38 32, 34 146, 72 146" />
                                        <path class="conv-track" d="M 0 108 C 36 108, 36 146, 72 146" />
                                        <path class="conv-track" d="M 0 184 C 36 184, 36 146, 72 146" />
                                        <path class="conv-track" d="M 0 260 C 38 260, 34 146, 72 146" />
                                        <path
                                            class="conv-pulse"
                                            data-state={move || if pr_conflict_count.get() > 0 { "conflict" } else { "pass" }}
                                            d="M 0 32 C 38 32, 34 146, 72 146"
                                        />
                                        <path
                                            class="conv-pulse"
                                            data-state={move || if active_blocker_count.get() > 0 { "conflict" } else { "pass" }}
                                            d="M 0 108 C 36 108, 36 146, 72 146"
                                        />
                                        <path
                                            class="conv-pulse"
                                            data-state={move || if adr_drift_count.get() > 0 { "conflict" } else { "pass" }}
                                            d="M 0 184 C 36 184, 36 146, 72 146"
                                        />
                                        <path
                                            class="conv-pulse"
                                            data-state={move || if projected_score.get() >= 85 { "pass" } else { "sim" }}
                                            d="M 0 260 C 38 260, 34 146, 72 146"
                                        />
                                    </svg>

                                    // Mobile vertical fan-in SVG
                                    <svg class="conv-lines-mobile" viewBox="0 0 320 44" preserveAspectRatio="none" aria-hidden="true">
                                        <path class="conv-track" d="M 80 0 C 80 24, 160 18, 160 44" />
                                        <path class="conv-track" d="M 240 0 C 240 24, 160 18, 160 44" />
                                        <path
                                            class="conv-pulse"
                                            data-state={move || if active_blocker_count.get() > 0 { "conflict" } else { "pass" }}
                                            d="M 80 0 C 80 24, 160 18, 160 44"
                                        />
                                        <path
                                            class="conv-pulse"
                                            data-state={move || if adr_drift_count.get() > 0 { "conflict" } else { "pass" }}
                                            d="M 240 0 C 240 24, 160 18, 160 44"
                                        />
                                    </svg>

                                    // Central Engine Node
                                    <div class="conv-engine">
                                        <div style="display:flex;align-items:center;gap:10px;">
                                            <span class="brand-mark" style="width:30px;height:30px;border-radius:8px;">
                                                <LineIcon kind=IconKind::Mark />
                                            </span>
                                            <div>
                                                <div style="font-size:13.5px;font-weight:600;line-height:1.2;">"SENTINEL Engine"</div>
                                                <div class="t-meta" style="font-size:11.5px;">"Cross-checks signals"</div>
                                            </div>
                                        </div>
                                        <ul class="conv-engine-rules">
                                            <li>"PR ↔ Policy rules"</li>
                                            <li>"Ticket ↔ Service impact"</li>
                                            <li>"85% launch threshold"</li>
                                        </ul>
                                        <span class=move || if active_blocker_count.get() == 0 { "badge badge-green" } else { "badge badge-neutral" }>
                                            {move || {
                                                let n = active_blocker_count.get();
                                                if n == 0 { "All checks pass".to_string() } else { format!("{n} conflicts found") }
                                            }}
                                        </span>
                                    </div>

                                    // Desktop horizontal arrow out
                                    <svg class="conv-out-desktop" viewBox="0 0 56 48" aria-hidden="true">
                                        <path class="conv-track" d="M 0 24 L 46 24" />
                                        <path
                                            class="conv-pulse"
                                            data-state={move || {
                                                let s = projected_score.get();
                                                if s >= 85 { "pass" } else if s >= 70 { "sim" } else { "conflict" }
                                            }}
                                            d="M 0 24 L 46 24"
                                        />
                                        <path class="conv-arrow" d="M 40 18 L 48 24 L 40 30" />
                                    </svg>

                                    // Mobile vertical drop arrow out
                                    <svg class="conv-out-mobile" viewBox="0 0 48 34" aria-hidden="true">
                                        <path class="conv-track" d="M 24 0 L 24 27" />
                                        <path
                                            class="conv-pulse"
                                            data-state={move || {
                                                let s = projected_score.get();
                                                if s >= 85 { "pass" } else if s >= 70 { "sim" } else { "conflict" }
                                            }}
                                            d="M 24 0 L 24 27"
                                        />
                                        <path class="conv-arrow" d="M 18 21 L 24 29 L 30 21" />
                                    </svg>

                                    // Dynamic Release Verdict card
                                    <div class="conv-verdict" data-tone=verdict_tone>
                                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                            <span class="t-meta">{move || format!("Release {}", release_name.get())}</span>
                                            <span class=move || match verdict_tone.get() {
                                                "green" => "badge badge-green",
                                                "orange" => "badge badge-orange",
                                                _ => "badge badge-red",
                                            }>
                                                {verdict_label}
                                            </span>
                                        </div>
                                        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;" aria-live="polite">
                                            <span class="t-stat tabular" style="font-size:32px;font-weight:600;">
                                                {move || format!("{}%", projected_score.get())}
                                            </span>
                                            <span class="t-meta">
                                                {move || {
                                                    let s = projected_score.get();
                                                    if s >= 85 { "Ready to ship".to_string() } else { format!("+{}% to pass", 85 - s) }
                                                }}
                                            </span>
                                        </div>
                                        <div>
                                            <div class="gate-meter">
                                                <div
                                                    class="gate-meter-fill"
                                                    style={move || {
                                                        let pct = (projected_score.get().clamp(0, 100) as f64) / 100.0;
                                                        let col = match verdict_tone.get() {
                                                            "green" => "var(--green)",
                                                            "orange" => "var(--orange)",
                                                            _ => "var(--red)",
                                                        };
                                                        format!("transform:scaleX({pct:.3});background:{col};")
                                                    }}
                                                ></div>
                                                <div class="gate-meter-tick" aria-hidden="true"></div>
                                            </div>
                                            <div class="gate-meter-scale">
                                                <span>"0%"</span>
                                                <span class="gate-meter-scale-mark">"85% gate"</span>
                                                <span>"100%"</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </figure>

                            // Equal-column 5-stage user-verb rail (fixes 768px orphan, drives particle depth focus)
                            <div style="margin-top:20px;padding-top:18px;border-top:0.5px solid var(--separator);">
                                <div class="pipeline-grid" role="group" aria-label="Verification steps">
                                    {pipeline.into_iter().enumerate().map(|(idx, (step, name, detail, _, _, _route))| {
                                        let is_sel = move || active_step.get() == idx;
                                        view! {
                                            <button
                                                type="button"
                                                class="step-card"
                                                data-active={move || is_sel().to_string()}
                                                aria-pressed={move || is_sel().to_string()}
                                                on:mouseenter=move |_| set_active_step.set(idx)
                                                on:click=move |_| {
                                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                                    set_active_step.set(idx);
                                                }
                                            >
                                                <div style="display:flex;align-items:center;justify-content:space-between;">
                                                    <span class="t-meta mono">{step}</span>
                                                    <LineIcon kind=IconKind::ArrowRight />
                                                </div>
                                                <div style="font-size:13.5px;font-weight:600;color:var(--label);margin-top:6px;">{name}</div>
                                                <div class="t-meta" style="margin-top:2px;font-size:11.5px;">{detail}</div>
                                            </button>
                                        }
                                    }).collect_view()}
                                </div>

                                {move || {
                                    let (step, name, _, summary, metric, target_route) = pipeline[active_step.get()];
                                    view! {
                                        <div class="inner-card" style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
                                            <div style="min-width:0;flex:1;">
                                                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                                    <span class="t-meta mono" style="color:var(--accent-text);">{step}</span>
                                                    <span class="t-headline">{name}</span>
                                                    <span class="badge badge-neutral">{metric}</span>
                                                </div>
                                                <p class="t-sub" style="margin-top:4px;line-height:1.5;">{summary}</p>
                                            </div>
                                            <button
                                                type="button"
                                                class="btn btn-secondary btn-sm"
                                                on:click=move |_| {
                                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                                    on_enter_cockpit.run(target_route);
                                                }
                                            >
                                                <span>"Open step"</span>
                                                <LineIcon kind=IconKind::ArrowRight />
                                            </button>
                                        </div>
                                    }
                                }}
                            </div>

                            // Sleek 4-tool horizontal integration strip
                            <div class="tool-strip">
                                {tools.into_iter().map(|(glyph, name, meta, route)| {
                                    view! {
                                        <button
                                            type="button"
                                            class="tool-strip-item"
                                            on:click=move |_| {
                                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                                on_enter_cockpit.run(route);
                                            }
                                        >
                                            <span class="conv-icon-well">{mini_glyph(glyph)}</span>
                                            <div style="min-width:0;flex:1;">
                                                <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">{name}</div>
                                                <div class="t-meta" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">{meta}</div>
                                            </div>
                                        </button>
                                    }
                                }).collect_view()}
                            </div>
                        </div>
                    </section>

                    // =================================================================
                    // CHAPTER 2 — Signature Visual #2: Caught Before Launch (Diff Card)
                    // =================================================================
                    <section id="proof" class="landing-chapter scroll-reveal" style="scroll-margin-top:88px;">
                        <div class="chapter-head">
                            <div>
                                <h2>"Caught before launch"</h2>
                                <p class="t-sub" style="margin-top:6px;">
                                    "Without SENTINEL, code and team rules contradict each other silently. With SENTINEL, every mismatch stops before deploy."
                                </p>
                            </div>
                            <Show when={move || !decisions.get().is_empty()} fallback=|| ()>
                                <div class="diff-adr-tabs" role="tablist" aria-label="Policy conflicts">
                                    <For
                                        each=move || decisions.get()
                                        key=|d| format!("{}|{}|{}", d.id, d.title, d.status)
                                        children=move |adr| {
                                            let aid = adr.id.clone();
                                            let aid_cmp = aid.clone();
                                            let is_sel = Signal::derive(move || active_adr_id.get() == aid_cmp);
                                            view! {
                                                <button
                                                    type="button"
                                                    role="tab"
                                                    class="node-chip"
                                                    aria-selected={move || is_sel.get().to_string()}
                                                    aria-pressed={move || is_sel.get().to_string()}
                                                    style="height:32px;padding:0 12px;font-size:12px;"
                                                    on:click=move |_| {
                                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                                        set_active_adr_id.set(aid.clone());
                                                    }
                                                >
                                                    <span>{adr.id}</span>
                                                </button>
                                            }
                                        }
                                    />
                                </div>
                            </Show>
                        </div>

                        <div class="spatial-card">
                            <Show
                                when={move || !decisions.get().is_empty()}
                                fallback=|| view! {
                                    <EmptyState
                                        title="No policy conflicts detected"
                                        description="All architecture decision rules match the current release configuration."
                                    />
                                }
                            >
                                {move || {
                                    let all_d = decisions.get();
                                    let cur_id = active_adr_id.get();
                                    let Some(adr) = all_d.into_iter().find(|d| d.id == cur_id) else {
                                        return ().into_any();
                                    };
                                    let risk_opt = risks.get().into_iter().find(|r| r.id == adr.risk_id);
                                    let act_opt = actions.get().into_iter().find(|a| a.id == adr.action_id);
                                    let is_done = completed_action_ids.get().contains(&adr.action_id);
                                    let is_sim = what_if_ids.get().contains(&adr.risk_id);
                                    let resolved = is_done || is_sim;
                                    let ratio = compute_drift_ratio(&adr.decision_text, &adr.runtime_text);
                                    let source_a = risk_opt.as_ref().map(|r| r.source_a.clone()).unwrap_or_else(|| "Runtime config".to_string());
                                    let source_b = risk_opt.as_ref().map(|r| r.source_b.clone()).unwrap_or_else(|| format!("{} · Ratified rule", adr.id));
                                    let ticket = risk_opt.as_ref().map(|r| r.ticket.clone()).unwrap_or_else(|| adr.risk_id.clone());
                                    let mitigation = risk_opt.as_ref().map(|r| r.mitigation.clone()).unwrap_or_else(|| "Align runtime with policy".to_string());
                                    let rid_trace = adr.risk_id.clone();
                                    let rid_sim = adr.risk_id.clone();
                                    let delta_lbl = act_opt.as_ref().map(|a| a.delta.clone()).unwrap_or_else(|| "+0%".to_string());

                                    view! {
                                        <div>
                                            <div class="diff-split">
                                                // Left pane: Approved Rule / Policy
                                                <div class="diff-pane">
                                                    <div class="diff-pane-head">
                                                        <span style="font-weight:600;color:var(--label);">
                                                            "Approved rule · "
                                                            <span class="mono" style="color:var(--label-2);font-weight:500;">{adr.id.clone()}</span>
                                                        </span>
                                                        <span class="t-meta">{adr.owner.clone()}</span>
                                                    </div>
                                                    <div class="diff-code-line" data-tone="add">
                                                        <span aria-hidden="true" style="font-weight:600;">"+"</span>
                                                        <span class="diff-token-add">{adr.decision_text.clone()}</span>
                                                    </div>
                                                    {ratio.as_ref().map(|(p_pct, _a_pct, _cap)| view! {
                                                        <div class="diff-ratio">
                                                            <div class="diff-bar-track">
                                                                <div
                                                                    class="diff-bar-fill"
                                                                    style=format!("transform:scaleX({p_pct:.3});background:var(--green);")
                                                                ></div>
                                                            </div>
                                                            <span class="t-meta" style="font-size:11.5px;">"Policy target"</span>
                                                        </div>
                                                    })}
                                                    <div class="diff-pane-foot">
                                                        <span class="mono">{source_b}</span>
                                                        <span>"Ratified policy"</span>
                                                    </div>
                                                </div>

                                                // Right pane: Actual Code / Config Change (flips to green when simulated or patched)
                                                <div class="diff-pane">
                                                    <div class="diff-pane-head">
                                                        <span style="font-weight:600;color:var(--label);">
                                                            "What shipped in PR · "
                                                            <span class="mono" style="color:var(--accent-text);font-weight:500;">{ticket}</span>
                                                        </span>
                                                        {if is_done {
                                                            view! { <span class="badge badge-green">"Patched"</span> }.into_any()
                                                        } else if is_sim {
                                                            view! { <span class="badge badge-orange">"Simulated"</span> }.into_any()
                                                        } else {
                                                            view! { <span class="badge badge-red">{adr.status.clone()}</span> }.into_any()
                                                        }}
                                                    </div>
                                                    {if resolved {
                                                        view! {
                                                            <div class="diff-code-line" data-tone="add">
                                                                <span aria-hidden="true" style="font-weight:600;">"+"</span>
                                                                <div>
                                                                    <div style="font-size:11px;color:var(--label-3);text-decoration:line-through;margin-bottom:2px;">
                                                                        {adr.runtime_text.clone()}
                                                                    </div>
                                                                    <span class="diff-token-add">{adr.decision_text.clone()}</span>
                                                                </div>
                                                            </div>
                                                        }.into_any()
                                                    } else {
                                                        view! {
                                                            <div class="diff-code-line" data-tone="del">
                                                                <span aria-hidden="true" style="font-weight:600;">"−"</span>
                                                                <span class="diff-token-del">{adr.runtime_text.clone()}</span>
                                                            </div>
                                                        }.into_any()
                                                    }}
                                                    {ratio.map(|(p_pct, a_pct, caption)| {
                                                        let bar_pct = if resolved { p_pct } else { a_pct };
                                                        let bar_col = if resolved { "var(--green)" } else { "var(--red)" };
                                                        let bar_txt = if resolved { "Aligned with approved policy".to_string() } else { caption };
                                                        view! {
                                                            <div class="diff-ratio">
                                                                <div class="diff-bar-track">
                                                                    <div
                                                                        class="diff-bar-fill"
                                                                        style=format!("transform:scaleX({bar_pct:.3});background:{bar_col};")
                                                                    ></div>
                                                                </div>
                                                                <span class="t-meta" style="font-size:11.5px;">{bar_txt}</span>
                                                            </div>
                                                        }
                                                    })}
                                                    <div class="diff-pane-foot">
                                                        <span class="mono">{source_a}</span>
                                                        <span>{if resolved { "Conflict cleared" } else { "Without SENTINEL: deploys silently" }}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div class="diff-action-strip">
                                                <div style="min-width:0;flex:1;">
                                                    <span class="t-meta">"Recommended fix: "</span>
                                                    <span style="font-size:13px;font-weight:500;">{mitigation}</span>
                                                </div>
                                                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                                    <button
                                                        type="button"
                                                        class="btn btn-ghost btn-sm"
                                                        on:click=move |_| {
                                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                                            on_trace_risk.run(rid_trace.clone());
                                                        }
                                                    >
                                                        "Trace"
                                                    </button>
                                                    {if is_done {
                                                        view! { <span class="badge badge-green">"Resolved"</span> }.into_any()
                                                    } else {
                                                        let lbl_sim = if is_sim { "Simulating".to_string() } else { format!("Preview ({delta_lbl})") };
                                                        view! {
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    class="btn btn-secondary btn-sm"
                                                                    on:click=move |_| toggle_sim(rid_sim.clone())
                                                                >
                                                                    {lbl_sim}
                                                                </button>
                                                                {act_opt.map(|act| view! {
                                                                    <button
                                                                        type="button"
                                                                        class="btn btn-primary btn-sm"
                                                                        on:click=move |_| {
                                                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                                                            on_request_approve.run(act.clone());
                                                                        }
                                                                    >
                                                                        {format!("Fix ({})", act.delta)}
                                                                    </button>
                                                                })}
                                                            </>
                                                        }.into_any()
                                                    }}
                                                </div>
                                            </div>
                                        </div>
                                    }.into_any()
                                }}
                            </Show>
                        </div>
                    </section>

                    // =================================================================
                    // CHAPTER 3 — Signature Visual #3: Live Blast Radius Mini-Graph
                    // =================================================================
                    <section id="blast-radius" class="landing-chapter scroll-reveal" style="scroll-margin-top:88px;">
                        <div class="chapter-head">
                            <div>
                                <h2>"See what's at risk"</h2>
                                <p class="t-sub" style="margin-top:6px;">
                                    "Select any service to trace how a single blocked change ripples toward launch."
                                </p>
                            </div>
                            <button
                                type="button"
                                class="btn btn-ghost btn-xs"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Graph);
                                }
                            >
                                <span>"Open full graph"</span>
                                <LineIcon kind=IconKind::ArrowRight />
                            </button>
                        </div>

                        <div class="grid-blast">
                            // Left: Mini Dependency Path Graph + Dot-free selector chips
                            <div class="spatial-card">
                                <div class="blast-stage">
                                    // Desktop/Tablet 4-Rank CSS Grid with central-corridor SVG edges
                                    <div class="blast-graph-desktop" role="group" aria-label="Service blast radius diagram">
                                        <svg class="blast-edges-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                                            {move || {
                                                let cur = active_node.get();
                                                let done = completed_action_ids.get();
                                                let sim = what_if_ids.get();
                                                let rs = risks.get();
                                                edges.get().into_iter().filter_map(|e| {
                                                    let d = match (e.from.as_str(), e.to.as_str()) {
                                                        ("edge", "auth") => "M 12.5 50 C 23 50, 27 20.8, 37.5 20.8",
                                                        ("edge", "billing") => "M 12.5 50 C 23 50, 27 79.2, 37.5 79.2",
                                                        ("auth", "ledger") => "M 37.5 20.8 L 62.5 20.8",
                                                        ("billing", "stripe") => "M 37.5 79.2 L 62.5 79.2",
                                                        ("auth", "release") => "M 37.5 20.8 C 48 20.8, 48 50, 56 50 L 87.5 50",
                                                        ("billing", "release") => "M 37.5 79.2 C 48 79.2, 48 50, 56 50 L 87.5 50",
                                                        ("ledger", "release") => "M 62.5 20.8 C 75 20.8, 76 50, 87.5 50",
                                                        _ => return None,
                                                    };
                                                    let touches = e.from == cur || e.to == cur;
                                                    let state = match &e.critical_action {
                                                        Some(aid) => {
                                                            let is_sim = rs.iter().any(|r| &r.action_id == aid && sim.contains(&r.id));
                                                            if done.contains(aid) || is_sim { "resolved" } else { "critical" }
                                                        }
                                                        None => "normal",
                                                    };
                                                    Some(view! {
                                                        <path
                                                            class="blast-edge"
                                                            d=d
                                                            data-state=state
                                                            data-dim={(!touches).to_string()}
                                                        />
                                                    })
                                                }).collect_view()
                                            }}
                                        </svg>

                                        <For
                                            each=move || nodes.get()
                                            key=|n| format!("{}|{}|{}|{}|{}", n.id, n.label, n.health, n.x, n.y)
                                            children=move |node| {
                                                let nid = node.id.clone();
                                                let nid_cmp = nid.clone();
                                                let nid_rel = nid.clone();
                                                let node_h = StoredValue::new(node.clone());
                                                let grid_style = match node.id.as_str() {
                                                    "edge" => "grid-column:1;grid-row:1 / 4;",
                                                    "auth" => "grid-column:2;grid-row:1;",
                                                    "billing" => "grid-column:2;grid-row:3;",
                                                    "ledger" => "grid-column:3;grid-row:1;",
                                                    "stripe" => "grid-column:3;grid-row:3;",
                                                    "release" => "grid-column:4;grid-row:1 / 4;",
                                                    _ => "",
                                                };
                                                view! {
                                                    <button
                                                        type="button"
                                                        class="blast-node"
                                                        style=grid_style
                                                        data-health={move || effective_node_health(&node_h.get_value()).0}
                                                        data-dim={move || (!is_node_related(&nid_rel)).to_string()}
                                                        aria-pressed={move || (active_node.get() == nid_cmp).to_string()}
                                                        on:click=move |_| {
                                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                                            set_active_node.set(nid.clone());
                                                        }
                                                    >
                                                        <span class="blast-node-label">{node.label}</span>
                                                        <span class="blast-node-state">
                                                            {move || effective_node_health(&node_h.get_value()).1}
                                                        </span>
                                                    </button>
                                                }
                                            }
                                        />
                                    </div>

                                    // Mobile (< 600px) Vertical 4-Tier Path Flow
                                    <div class="blast-graph-mobile" role="group" aria-label="Service blast radius path">
                                        {move || {
                                            let all = nodes.get();
                                            let find_n = |id: &str| all.iter().find(|n| n.id == id).cloned();
                                            let render_tile = |n: GraphNode| {
                                                let nid = n.id.clone();
                                                let nid_cmp = nid.clone();
                                                let (hk, hl) = effective_node_health(&n);
                                                view! {
                                                    <button
                                                        type="button"
                                                        class="blast-node"
                                                        data-health=hk
                                                        aria-pressed={move || (active_node.get() == nid_cmp).to_string()}
                                                        on:click=move |_| {
                                                            play_sound(SoundEffect::Click, sound_enabled.get());
                                                            set_active_node.set(nid.clone());
                                                        }
                                                    >
                                                        <span class="blast-node-label">{n.label}</span>
                                                        <span class="blast-node-state">{hl}</span>
                                                    </button>
                                                }
                                            };
                                            view! {
                                                <>
                                                    {find_n("edge").map(render_tile)}
                                                    <svg class="blast-mobile-conn" viewBox="0 0 320 24" preserveAspectRatio="none" aria-hidden="true">
                                                        <path class="blast-edge" d="M 160 0 C 160 12, 80 12, 80 24" />
                                                        <path class="blast-edge" d="M 160 0 C 160 12, 240 12, 240 24" />
                                                    </svg>
                                                    <div class="blast-mobile-pair">
                                                        {find_n("auth").map(render_tile)}
                                                        {find_n("billing").map(render_tile)}
                                                    </div>
                                                    <svg class="blast-mobile-conn" viewBox="0 0 320 24" preserveAspectRatio="none" aria-hidden="true">
                                                        <path class="blast-edge" d="M 80 0 L 80 24" />
                                                        <path class="blast-edge" d="M 240 0 L 240 24" />
                                                    </svg>
                                                    <div class="blast-mobile-pair">
                                                        {find_n("ledger").map(render_tile)}
                                                        {find_n("stripe").map(render_tile)}
                                                    </div>
                                                    <svg class="blast-mobile-conn" viewBox="0 0 320 24" preserveAspectRatio="none" aria-hidden="true">
                                                        <path class="blast-edge" d="M 80 0 C 80 12, 160 12, 160 24" />
                                                        <path class="blast-edge" d="M 240 0 C 240 12, 160 12, 160 24" />
                                                    </svg>
                                                    {find_n("release").map(render_tile)}
                                                </>
                                            }
                                        }}
                                    </div>
                                </div>

                                // Dot-free node chip pills (strict user constraint preserved)
                                <div class="node-chip-grid" role="group" aria-label="Topology nodes" style="margin-top:12px;">
                                    <For
                                        each=move || nodes.get()
                                        key=|n| format!("{}|{}|{}", n.id, n.label, n.health)
                                        children=move |node| {
                                            let id_str = node.id.clone();
                                            let id_cmp = id_str.clone();
                                            let is_pressed = Signal::derive(move || active_node.get() == id_cmp);
                                            view! {
                                                <button
                                                    type="button"
                                                    class="node-chip"
                                                    style="height:32px;padding:0 12px;font-size:12.5px;"
                                                    aria-pressed={move || is_pressed.get().to_string()}
                                                    on:click=move |_| {
                                                        play_sound(SoundEffect::Click, sound_enabled.get());
                                                        set_active_node.set(id_str.clone());
                                                    }
                                                >
                                                    <span>{node.label}</span>
                                                </button>
                                            }
                                        }
                                    />
                                </div>

                                <div style="margin-top:14px;padding-top:14px;border-top:0.5px solid var(--separator);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                                    <span class="t-sub" style="min-width:0;flex:1;">
                                        {move || {
                                            let cur = active_node.get();
                                            let done = completed_action_ids.get();
                                            let sim = what_if_ids.get();
                                            let all_nodes = nodes.get();
                                            let Some(node) = all_nodes.iter().find(|n| n.id == cur).or_else(|| all_nodes.first()) else {
                                                return "No topology nodes loaded".to_string();
                                            };
                                            if let Some(ref aid) = node.action_id {
                                                if done.contains(aid) {
                                                    return format!("{} is clear — verified for launch.", node.label);
                                                }
                                            }
                                            if let Some(ref rid) = node.risk_id {
                                                if sim.contains(rid) {
                                                    return format!("{} is clear in your simulated preview.", node.label);
                                                }
                                                if let Some(risk) = risks.get().into_iter().find(|r| &r.id == rid) {
                                                    return format!("{} is blocked by {} — {}.", node.label, risk.ticket, risk.mitigation);
                                                }
                                            }
                                            format!("{} is healthy — no open blockers.", node.label)
                                        }}
                                    </span>
                                    <button
                                        type="button"
                                        class="btn btn-secondary btn-sm"
                                        on:click=move |_| {
                                            play_sound(SoundEffect::Tab, sound_enabled.get());
                                            let cur = active_node.get_untracked();
                                            let target = nodes
                                                .get_untracked()
                                                .into_iter()
                                                .find(|n| n.id == cur)
                                                .and_then(|n| n.risk_id);
                                            if let Some(rid) = target {
                                                on_select_risk.run(rid);
                                            } else {
                                                on_enter_cockpit.run(ScreenId::Graph);
                                            }
                                        }
                                    >
                                        "Inspect service"
                                    </button>
                                </div>
                            </div>

                            // Right: Live Gate Impact Breakdown (zero empty void!)
                            <div class="spatial-card" style="display:flex;flex-direction:column;">
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                    <span class="t-headline">"Launch readiness"</span>
                                    <span class=move || if active_blocker_count.get() == 0 { "badge badge-green" } else { "badge badge-blue" }>
                                        {move || {
                                            let n = active_blocker_count.get();
                                            if n == 0 { "Cleared".to_string() } else { format!("{n} left") }
                                        }}
                                    </span>
                                </div>

                                <div style="margin-top:14px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
                                    <span class="t-stat tabular">{move || format!("{}%", projected_score.get())}</span>
                                    <Show when={move || projected_score.get() < max_reachable_score.get()} fallback=|| ()>
                                        <span class="t-meta mono">{move || format!("→ {}% max", max_reachable_score.get())}</span>
                                    </Show>
                                </div>
                                <div class="t-meta" style="margin-top:4px;">
                                    {move || {
                                        if projected_score.get() >= 85 {
                                            "Clears 85% gate — eligible to ship"
                                        } else {
                                            "Needs 85% to pass launch review"
                                        }
                                    }}
                                </div>

                                <div class="impact-list" style="margin-bottom:16px;">
                                    <For
                                        each=move || risks.get()
                                        key=|r| format!("{}|{}|{}", r.id, r.ticket, r.impact_delta)
                                        children=move |risk| {
                                            let aid = risk.action_id.clone();
                                            let rid = risk.id.clone();
                                            let max_d = risks.get_untracked().iter().map(|x| x.impact_delta).max().unwrap_or(14).max(1);
                                            let width_pct = (risk.impact_delta as f64 / max_d as f64).clamp(0.12, 1.0);
                                            let resolved = Signal::derive(move || {
                                                completed_action_ids.get().contains(&aid) || what_if_ids.get().contains(&rid)
                                            });
                                            view! {
                                                <div class="impact-row">
                                                    <div class="impact-row-head">
                                                        <span class="mono" style="font-weight:500;">{risk.ticket}</span>
                                                        <span class="mono" style=move || if resolved.get() { "color:var(--green-text);" } else { "color:var(--label-2);" }>
                                                            {move || if resolved.get() { "Cleared".to_string() } else { format!("+{}%", risk.impact_delta) }}
                                                        </span>
                                                    </div>
                                                    <div class="diff-bar-track">
                                                        <div
                                                            class="diff-bar-fill"
                                                            style=move || format!(
                                                                "transform:scaleX({width_pct:.3});background:{};",
                                                                if resolved.get() { "var(--green)" } else { "var(--accent)" }
                                                            )
                                                        ></div>
                                                    </div>
                                                </div>
                                            }
                                        }
                                    />
                                </div>

                                <button
                                    type="button"
                                    class="btn btn-secondary btn-sm"
                                    style="width:100%;margin-top:auto;"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                        on_enter_cockpit.run(ScreenId::Actions);
                                    }
                                >
                                    <span>"Review fixes"</span>
                                    <LineIcon kind=IconKind::ArrowRight />
                                </button>
                            </div>
                        </div>
                    </section>

                    // =================================================================
                    // CHAPTER 4 — Built for Every Launch Role (Outcome-first)
                    // =================================================================
                    <section id="roles" class="landing-section scroll-reveal">
                        <div class="chapter-head">
                            <div>
                                <h2>"Built for the people who sign off"</h2>
                                <p class="t-sub" style="margin-top:6px;">
                                    "One shared truth for engineering, reliability, and release review."
                                </p>
                            </div>
                        </div>

                        <div class="grid-roles">
                            <button
                                type="button"
                                class="spatial-card interactive-card"
                                style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Risks);
                                }
                            >
                                <div>
                                    <span class="conv-icon-well">{mini_glyph("users")}</span>
                                    <h3 class="t-headline" style="margin-top:12px;">"Engineering leads"</h3>
                                    <p class="t-sub" style="margin-top:6px;line-height:1.5;">
                                        "Ship without surprise rollbacks. Every blocking PR, ticket, and rule conflict ranked in one queue before code freeze."
                                    </p>
                                </div>
                                <div style="display:flex;align-items:center;justify-content:space-between;padding-top:12px;border-top:0.5px solid var(--separator);">
                                    <span class="t-meta mono">{move || format!("{} open blockers", active_blocker_count.get())}</span>
                                    <LineIcon kind=IconKind::ArrowRight />
                                </div>
                            </button>

                            <button
                                type="button"
                                class="spatial-card interactive-card"
                                style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Graph);
                                }
                            >
                                <div>
                                    <span class="conv-icon-well">{mini_glyph("trace")}</span>
                                    <h3 class="t-headline" style="margin-top:12px;">"Platform & SRE"</h3>
                                    <p class="t-sub" style="margin-top:6px;line-height:1.5;">
                                        "See what breaks before paging on-call. Trace which core services sit behind a risky change before traffic hits it."
                                    </p>
                                </div>
                                <div style="display:flex;align-items:center;justify-content:space-between;padding-top:12px;border-top:0.5px solid var(--separator);">
                                    <span class="t-meta mono">{move || format!("{} services linked", nodes.get().len())}</span>
                                    <LineIcon kind=IconKind::ArrowRight />
                                </div>
                            </button>

                            <button
                                type="button"
                                class="spatial-card interactive-card"
                                style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;"
                                on:click=move |_| {
                                    play_sound(SoundEffect::Tab, sound_enabled.get());
                                    on_enter_cockpit.run(ScreenId::Decisions);
                                }
                            >
                                <div>
                                    <span class="conv-icon-well">{mini_glyph("shield")}</span>
                                    <h3 class="t-headline" style="margin-top:12px;">"Security & CAB"</h3>
                                    <p class="t-sub" style="margin-top:6px;line-height:1.5;">
                                        "Prove policies held on every launch. Catch rule overrides automatically and export a timestamped sign-off trail."
                                    </p>
                                </div>
                                <div style="display:flex;align-items:center;justify-content:space-between;padding-top:12px;border-top:0.5px solid var(--separator);">
                                    <span class="t-meta mono">{move || format!("{} rule conflicts · {} fixes", adr_drift_count.get(), actions.get().len())}</span>
                                    <LineIcon kind=IconKind::ArrowRight />
                                </div>
                            </button>
                        </div>
                    </section>

                    // =================================================================
                    // CHAPTER 5 — Open Blockers Register + Inline Gate Legend + FAQ
                    // =================================================================
                    <section id="register" class="landing-section scroll-reveal" style="scroll-margin-top:88px;">
                        <div class="spatial-card">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;gap:12px;flex-wrap:wrap;">
                                <div>
                                    <h2 class="t-title-2">{move || format!("Release {} blockers", release_name.get())}</h2>
                                    <p class="t-meta" style="margin-top:4px;">"Synced live with the preview above and the full Cockpit."</p>
                                </div>
                                <button
                                    type="button"
                                    class="btn btn-secondary btn-sm"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                        on_enter_cockpit.run(ScreenId::Risks);
                                    }
                                >
                                    <span>"Open register"</span>
                                    <LineIcon kind=IconKind::ArrowRight />
                                </button>
                            </div>

                            <div class="apple-list" style="background:var(--bg-grouped);">
                                <Show
                                    when={move || !risks.get().is_empty()}
                                    fallback=|| view! {
                                        <EmptyState
                                            title="Zero blockers reported"
                                            description="Connect a live MCP server or switch back to the sample release to inspect blockers."
                                        />
                                    }
                                >
                                    <For
                                        each=move || risks.get()
                                        key=|r| format!("{}|{}|{}|{}|{}|{}", r.id, r.ticket, r.title, r.service, r.owner, r.impact_delta)
                                        children=move |risk| {
                                            let rid_view = StoredValue::new(risk.id.clone());
                                            let rid_trace = risk.id.clone();
                                            let aid = risk.action_id.clone();
                                            let act_id = risk.action_id.clone();
                                            let is_done = Signal::derive(move || completed_action_ids.get().contains(&aid));
                                            let linked_action = Signal::derive(move || {
                                                actions.get().into_iter().find(|a| a.id == act_id)
                                            });
                                            view! {
                                                <div class="apple-list-row" style="flex-wrap:wrap;">
                                                    <div style="min-width:220px;flex:1;">
                                                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                                            <span class="t-meta mono" style="color:var(--accent-text);">{risk.ticket}</span>
                                                            <span style="font-size:13.5px;font-weight:500;">{risk.title}</span>
                                                        </div>
                                                        <div class="t-meta" style="margin-top:2px;">
                                                            {format!("{} · {}", risk.service, risk.owner)}
                                                        </div>
                                                    </div>

                                                    <div style="display:flex;align-items:center;gap:8px;">
                                                        <Show
                                                            when=move || !is_done.get()
                                                            fallback=|| view! { <span class="badge badge-green">"Resolved"</span> }
                                                        >
                                                            <span class=risk.severity.badge_class()>{risk.severity.label()}</span>
                                                        </Show>
                                                        <button
                                                            type="button"
                                                            class="btn btn-ghost btn-sm"
                                                            on:click=move |_| {
                                                                play_sound(SoundEffect::Tab, sound_enabled.get());
                                                                on_trace_risk.run(rid_trace.clone());
                                                            }
                                                        >
                                                            "Trace"
                                                        </button>
                                                        <Show
                                                            when=move || !is_done.get()
                                                            fallback=move || view! {
                                                                <button
                                                                    type="button"
                                                                    class="btn btn-secondary btn-sm"
                                                                    on:click=move |_| {
                                                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                                                        on_select_risk.run(rid_view.get_value());
                                                                    }
                                                                >
                                                                    "Inspect"
                                                                </button>
                                                            }
                                                        >
                                                            <button
                                                                type="button"
                                                                class="btn btn-primary btn-sm"
                                                                on:click=move |_| {
                                                                    play_sound(SoundEffect::Click, sound_enabled.get());
                                                                    if let Some(act) = linked_action.get() {
                                                                        on_request_approve.run(act);
                                                                    }
                                                                }
                                                            >
                                                                {format!("Fix (+{}%)", risk.impact_delta)}
                                                            </button>
                                                        </Show>
                                                    </div>
                                                </div>
                                            }
                                        }
                                    />
                                </Show>
                            </div>

                            // Inline 3-pill gate rule legend
                            <div class="gate-legend">
                                <span class="gate-legend-item">
                                    <span class="badge badge-green">"Pass · 85–100%"</span>
                                    <span>"Ready for sign-off"</span>
                                </span>
                                <span class="gate-legend-item">
                                    <span class="badge badge-orange">"Conditional · 70–84%"</span>
                                    <span>"Needs manual override"</span>
                                </span>
                                <span class="gate-legend-item">
                                    <span class="badge badge-red">"Hold · 0–69%"</span>
                                    <span>"Critical conflict open"</span>
                                </span>
                                <span class="t-meta mono" style="margin-left:auto;">
                                    {move || format!("{} open", open_uncompleted_count.get())}
                                </span>
                            </div>
                        </div>

                        <div style="margin-top:32px;">
                            <h2 class="t-title-2" style="margin-bottom:14px;">"Common questions"</h2>
                            <div class="apple-list">
                                <details class="faq-item">
                                    <summary>
                                        <span>"How is the launch score calculated?"</span>
                                        <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                    </summary>
                                    <div class="faq-body">
                                        "Each release starts from its baseline readiness (61% in the sample release). Fixing or simulating each blocker adds its exact points until the score clears 85%."
                                    </div>
                                </details>
                                <details class="faq-item">
                                    <summary>
                                        <span>"Do these switches change live code or production?"</span>
                                        <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                    </summary>
                                    <div class="faq-body">
                                        "No. Switches only simulate the outcome in this preview. Approvals stay in Sandbox dry-run mode until you intentionally connect a live server."
                                    </div>
                                </details>
                                <details class="faq-item">
                                    <summary>
                                        <span>"What happens when we connect our MCP server?"</span>
                                        <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                    </summary>
                                    <div class="faq-body">
                                        "SENTINEL swaps the sample release for your live blockers, services, rules, and fixes — every gauge, diagram, diff, and trace updates automatically."
                                    </div>
                                </details>
                                <details class="faq-item">
                                    <summary>
                                        <span>"What keyboard shortcuts are available?"</span>
                                        <span class="faq-chevron"><LineIcon kind=IconKind::ChevronRight /></span>
                                    </summary>
                                    <div class="faq-body">
                                        "Press ⌘K (or Ctrl+K / /) for quick search, 0 for Overview, 1–8 for Cockpit views, and Esc to close any modal."
                                    </div>
                                </details>
                            </div>
                        </div>
                    </section>
                </main>

                // Footer landmark sits outside <main>, with quiet demoted tech specs
                <footer class="site-footer">
                    <div>
                        <div style="display:flex;align-items:center;gap:8px;">
                            <span class="brand-mark"><LineIcon kind=IconKind::Mark /></span>
                            <span style="font-size:14px;font-weight:600;">"SENTINEL"</span>
                        </div>
                        <div class="t-meta" style="margin-top:8px;">
                            {move || format!("Release {} · Pre-release gate", release_name.get())}
                        </div>
                        <details class="footer-specs">
                            <summary>
                                <span>"Under the hood"</span>
                                <LineIcon kind=IconKind::ChevronRight />
                            </summary>
                            <p>
                                "Rust · Leptos 0.7 CSR · wasm32-unknown-unknown · Three.js GLSL Particle Field (single draw call, paused off-tab, disposed in Cockpit) · Native Web Audio API · ⌘K & 0–8 shortcuts"
                            </p>
                        </details>
                    </div>

                    <div class="footer-links">
                        {footer_links.into_iter().map(|(label, screen)| {
                            view! {
                                <button
                                    type="button"
                                    class="btn btn-ghost btn-sm"
                                    on:click=move |_| {
                                        play_sound(SoundEffect::Tab, sound_enabled.get());
                                        on_enter_cockpit.run(screen);
                                    }
                                >
                                    {label}
                                </button>
                            }
                        }).collect_view()}
                        <button
                            type="button"
                            class="btn btn-secondary btn-sm"
                            on:click=move |_| {
                                play_sound(SoundEffect::Click, sound_enabled.get());
                                on_open_cmd.run(());
                            }
                        >
                            "⌘K"
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    }
}
