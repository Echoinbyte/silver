#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{WebviewUrl, WebviewWindowBuilder};

fn main() {
  tauri::Builder::default()
    .setup(|app| {
      WebviewWindowBuilder::new(
        app,
        "main",
        WebviewUrl::App("index.html".into()),
      )
      .title("silver")
      .maximized(true)
      .additional_browser_args("--disable-gpu --disable-software-rasterizer --disable-webgl --disable-logging --disable-breakpad")
      .build()?;

      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
