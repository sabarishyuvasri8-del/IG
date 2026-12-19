use leptos::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum IconKind {
    Mark,
    Home,
    Grid,
    Alert,
    Topology,
    Gauge,
    Trace,
    Diff,
    Action,
    Settings,
    VolumeOn,
    VolumeOff,
    ChevronLeft,
    ChevronRight,
    ArrowRight,
    Search,
    Check,
    RotateCcw,
    Copy,
    Sun,
    Moon,
}

#[component]
pub fn LineIcon(kind: IconKind) -> impl IntoView {
    let path = match kind {
        IconKind::Mark => {
            return view! {
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M8 1.5L13.5 4V8.2C13.5 11.4 11.1 13.7 8 14.7C4.9 13.7 2.5 11.4 2.5 8.2V4L8 1.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                    <circle cx="8" cy="8" r="1.75" fill="currentColor"/>
                </svg>
            }.into_any();
        }
        IconKind::Home => "M3 7.5L8 3l5 4.5V13.5a.5.5 0 0 1-.5.5h-3v-3.5h-3V14h-3a.5.5 0 0 1-.5-.5V7.5Z",
        IconKind::Grid => "M2.5 2.5h4.5v4.5H2.5V2.5Zm6.5 0h4.5v4.5H9V2.5ZM2.5 9h4.5v4.5H2.5V9Zm6.5 0h4.5v4.5H9V9Z",
        IconKind::Alert => "M8 2.2 14 13H2L8 2.2ZM8 6.2v3.3M8 11.4v.2",
        IconKind::Topology => "M3.5 4.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm9 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm-4.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM4.7 4.2l2.6 5.6m4-5.6-2.6 5.6M5 3h6",
        IconKind::Gauge => "M3.2 12A6 6 0 1 1 12.8 12M8 8l2.8-2.8",
        IconKind::Trace => "M2.5 8h2.2l1.6-4.2L8.7 12l1.8-4h3",
        IconKind::Diff => "M4 2.5v11M12 2.5v11M2.5 5.5h3M10.5 10.5h3M5.5 8h5",
        IconKind::Action => "M4 2.5l9 5.5-9 5.5V2.5Z",
        IconKind::Settings => "M8 5.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Zm0-3v1.4m0 8.8v1.4M2.2 8h1.4m8.8 0h1.4M3.9 3.9l1 1m6.2 6.2 1 1M12.1 3.9l-1 1M4.9 11.1l-1 1",
        IconKind::VolumeOn => "M2.5 6.5H5l3.5-3v9L5 9.5H2.5v-3Zm8.3-.7a3.2 3.2 0 0 1 0 4.4m2-6.2a5.8 5.8 0 0 1 0 8",
        IconKind::VolumeOff => "M2.5 6.5H5l3.5-3v9L5 9.5H2.5v-3Zm8 0 3 3m0-3-3 3",
        IconKind::ChevronLeft => "M10 3.5 5.5 8 10 12.5",
        IconKind::ChevronRight => "M6 3.5 10.5 8 6 12.5",
        IconKind::ArrowRight => "M3 8h10m0 0-4-4m4 4-4 4",
        IconKind::Search => "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm3.5-1L14 14",
        IconKind::Check => "M3.2 8.2 6.4 11.4 12.8 4.6",
        IconKind::RotateCcw => "M3.2 6.5A5 5 0 1 1 4.5 11M3 3.5v3h3",
        IconKind::Copy => "M5.5 5.5h7v7h-7v-7Zm-2 4.5V3.5a1 1 0 0 1 1-1H11",
        IconKind::Sun => "M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0-3v1.3m0 9.4V14M2 8h1.3m9.4 0H14M3.76 3.76l.92.92m6.64 6.64.92.92M12.24 3.76l-.92.92m-6.64 6.64-.92.92",
        IconKind::Moon => "M13.2 9.9A5.5 5.5 0 0 1 6.1 2.8a5.5 5.5 0 1 0 7.1 7.1Z",
    };

    view! {
        <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            class="nav-icon"
            aria-hidden="true"
        >
            <path
                d=path
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
            />
        </svg>
    }.into_any()
}
