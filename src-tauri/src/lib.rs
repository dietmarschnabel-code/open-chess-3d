use std::io::{Read, Write};
use std::net::{Shutdown, TcpStream, ToSocketAddrs};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager, State};

// Raw TCP connection for the FICS chess server (telnet protocol). Browsers cannot open raw sockets,
// so this lives in the native app. The protocol itself is handled in src/fics.ts.
#[derive(Default)]
struct Conn {
    stream: Mutex<Option<TcpStream>>,
    generation: AtomicU64,
}

/// Removes telnet negotiation bytes (IAC sequences) and carriage returns.
fn strip_telnet(data: &[u8]) -> String {
    let mut out = Vec::with_capacity(data.len());
    let mut i = 0;
    while i < data.len() {
        if data[i] == 255 {
            i += if i + 1 < data.len() && (251..=254).contains(&data[i + 1]) { 3 } else { 2 };
        } else {
            out.push(data[i]);
            i += 1;
        }
    }
    String::from_utf8_lossy(&out).replace('\r', "")
}

#[tauri::command]
async fn fics_connect(app: AppHandle, state: State<'_, Conn>, host: String, port: u16) -> Result<(), String> {
    let addr = (host.as_str(), port)
        .to_socket_addrs()
        .map_err(|e| e.to_string())?
        .next()
        .ok_or("host not found")?;
    let stream = TcpStream::connect_timeout(&addr, Duration::from_secs(10)).map_err(|e| e.to_string())?;
    let mut reader = stream.try_clone().map_err(|e| e.to_string())?;
    let my_gen = state.generation.fetch_add(1, Ordering::SeqCst) + 1;
    {
        let mut guard = state.stream.lock().map_err(|e| e.to_string())?;
        if let Some(old) = guard.take() {
            let _ = old.shutdown(Shutdown::Both);
        }
        *guard = Some(stream);
    }
    thread::spawn(move || {
        let mut buf = [0u8; 4096];
        loop {
            match reader.read(&mut buf) {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    let text = strip_telnet(&buf[..n]);
                    if !text.is_empty() {
                        let _ = app.emit("fics-data", text);
                    }
                }
            }
        }
        // Only report a closed connection if it was not replaced or closed on purpose.
        if app.state::<Conn>().generation.load(Ordering::SeqCst) == my_gen {
            let _ = app.emit("fics-closed", ());
        }
    });
    Ok(())
}

#[tauri::command]
fn fics_send(state: State<'_, Conn>, line: String) -> Result<(), String> {
    let mut guard = state.stream.lock().map_err(|e| e.to_string())?;
    let stream = guard.as_mut().ok_or("not connected")?;
    let clean = line.replace(['\r', '\n'], " ");
    stream.write_all(format!("{clean}\n").as_bytes()).map_err(|e| e.to_string())
}

#[tauri::command]
fn fics_disconnect(state: State<'_, Conn>) {
    state.generation.fetch_add(1, Ordering::SeqCst);
    if let Ok(mut guard) = state.stream.lock() {
        if let Some(s) = guard.take() {
            let _ = s.shutdown(Shutdown::Both);
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(Conn::default())
        .invoke_handler(tauri::generate_handler![fics_connect, fics_send, fics_disconnect])
        .run(tauri::generate_context!())
        .expect("error while running openchess3d");
}
