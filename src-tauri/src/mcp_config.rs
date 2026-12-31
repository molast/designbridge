use std::{
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
};
use toml_edit::{value, Array, DocumentMut, Item, Table};

fn config_path() -> Result<PathBuf, String> {
    let home = std::env::var_os("CODEX_HOME")
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .or_else(|| dirs::home_dir().map(|home| home.join(".codex")))
        .ok_or("无法确定 Codex 配置目录")?;
    Ok(home.join("config.toml"))
}

pub fn configured() -> bool {
    config_path()
        .ok()
        .and_then(|path| fs::read_to_string(path).ok())
        .and_then(|s| s.parse::<DocumentMut>().ok())
        .is_some_and(|doc| {
            let Some(server) = doc.get("mcp_servers").and_then(|s| s.get("designbridge")) else {
                return false;
            };
            if server.get("enabled").and_then(Item::as_bool) == Some(false)
                || server.get("url").is_some()
            {
                return false;
            }
            let command = server.get("command").and_then(Item::as_str);
            match command {
                Some("/bin/bash" | "bash") => server
                    .get("args")
                    .and_then(Item::as_array)
                    .and_then(|a| a.get(0))
                    .and_then(|v| v.as_str())
                    .is_some_and(|script| {
                        let path = Path::new(script);
                        path.is_file()
                            && path.ends_with("scripts/mcp.sh")
                            && path
                                .parent()
                                .and_then(Path::parent)
                                .is_some_and(|dir| dir.join("bin/designbridge-mcp").is_file())
                    }),
                Some(cmd) => {
                    Path::new(cmd).ends_with("designbridge-mcp") && Path::new(cmd).is_file()
                }
                None => false,
            }
        })
}

pub fn configure(launcher: &str) -> Result<(), String> {
    let path = config_path()?;
    update(&path, launcher).map_err(|err| {
        format!(
            "无法更新 {}，请检查文件权限和 TOML 格式（{err}）",
            path.display()
        )
    })
}

fn update(path: &Path, launcher: &str) -> io::Result<()> {
    let target = if path.is_symlink() {
        fs::canonicalize(path)?
    } else {
        path.to_owned()
    };
    let dir = target.parent().unwrap();
    fs::create_dir_all(dir)?;
    let original = match fs::read_to_string(&target) {
        Ok(s) => s,
        Err(e) if e.kind() == io::ErrorKind::NotFound => String::new(),
        Err(e) => return Err(e),
    };
    let invalid = || io::Error::new(io::ErrorKind::InvalidData, "配置格式无效，已保留原文件");
    let mut doc = original.parse::<DocumentMut>().map_err(|_| invalid())?;
    let servers = doc
        .entry("mcp_servers")
        .or_insert_with(|| {
            let mut table = Table::new();
            table.set_implicit(true);
            Item::Table(table)
        })
        .as_table_like_mut()
        .ok_or_else(invalid)?;
    let server = servers
        .entry("designbridge")
        .or_insert(Item::Table(Table::new()))
        .as_table_like_mut()
        .ok_or_else(invalid)?;
    for key in [
        "url",
        "http_headers",
        "env_http_headers",
        "bearer_token_env_var",
    ] {
        server.remove(key);
    }
    server.insert("command", value("/bin/bash"));
    let mut args = Array::new();
    args.push(launcher);
    server.insert("args", value(args));
    if server.contains_key("enabled") {
        server.insert("enabled", value(true));
    }
    let output = doc.to_string();
    if output == original {
        return Ok(());
    }
    output.parse::<DocumentMut>().map_err(|_| invalid())?;
    let mut tmp = tempfile::NamedTempFile::new_in(dir)?;
    tmp.write_all(output.as_bytes())?;
    tmp.as_file().sync_all()?;
    tmp.persist(target)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn registration_preserves_other_settings_and_is_repeatable() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("config.toml");
        let launcher = "/Users/Test User/plugins/designbridge/scripts/mcp.sh";
        let other = "# keep\n[mcp_servers.other]\ncommand = 'other'\n";
        fs::write(&path, format!("{other}[mcp_servers.designbridge]\nenabled=false\ncommand='old'\nstartup_timeout_sec=15\n")).unwrap();
        update(&path, launcher).unwrap();
        let first = fs::read_to_string(&path).unwrap();
        assert!(first.starts_with(other));
        let doc = first.parse::<DocumentMut>().unwrap();
        let server = &doc["mcp_servers"]["designbridge"];
        assert_eq!(server["args"][0].as_str(), Some(launcher));
        assert_eq!(server["enabled"].as_bool(), Some(true));
        assert_eq!(server["startup_timeout_sec"].as_integer(), Some(15));
        update(&path, launcher).unwrap();
        assert_eq!(fs::read_to_string(path).unwrap(), first);
    }

    #[test]
    fn invalid_config_is_untouched() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("config.toml");
        for content in ["[broken", "mcp_servers = 1"] {
            fs::write(&path, content).unwrap();
            assert!(update(&path, "/test").is_err());
            assert_eq!(fs::read_to_string(&path).unwrap(), content);
        }
    }
}
