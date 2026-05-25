use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

#[tauri::command]
fn toggle_ai_panel(app: AppHandle) -> Result<(), String> {
    app.emit("toggle-ai-panel", ())
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn retry_ai_load(app: AppHandle) -> Result<(), String> {
    app.emit("retry-ai-load", ())
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn zoom_in_reading(app: AppHandle) -> Result<(), String> {
    app.emit("zoom-reading", "in")
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn zoom_out_reading(app: AppHandle) -> Result<(), String> {
    app.emit("zoom-reading", "out")
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn current_reading_url(app: AppHandle) -> Result<Option<String>, String> {
    let Some(webview) = app.get_webview("reading-webview") else {
        return Ok(None);
    };

    webview
        .url()
        .map(|url| Some(url.to_string()))
        .map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle();
            handle
                .plugin(
                    tauri_plugin_global_shortcut::Builder::new()
                        .with_handler(|app, _, event| {
                            if event.state == ShortcutState::Pressed {
                                let _ = app.emit("toggle-ai-panel", ());
                            }
                        })
                        .build(),
                )
                .map_err(|error| error.to_string())?;

            handle
                .global_shortcut()
                .register(Shortcut::new(Some(Modifiers::ALT), Code::Space))
                .map_err(|error| error.to_string())?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            toggle_ai_panel,
            retry_ai_load,
            zoom_in_reading,
            zoom_out_reading,
            current_reading_url
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
