"""Apply the fixed-theme overlay to the extracted v3.7.0 build tree only."""
from pathlib import Path
import sys

src = Path(sys.argv[1]).resolve()
base = Path(__file__).resolve().parent
if not src.is_relative_to((base / 'build').resolve()) or src.name != 'Millennium-ec734e11052b3bb0a3027056c26e52cb3d16d350':
    raise SystemExit('Expected the local Millennium v3.7.0 build checkout')

def write(path, text):
    if path.read_text(encoding='utf8') != text:
        path.write_text(text, encoding='utf8')

write(src/'src/typescript/frontend/index.tsx', (base/'millennium-core.ts').read_text(encoding='utf8'))
path = src/'src/engine/plugin_manager.cc'
text = path.read_text(encoding='utf8')
start = text.index('\n{', text.index('std::vector<plugin_manager::plugin_t> plugin_manager::get_all_plugins()'))
end = text.index('\n}', start) + 2
write(path, text[:start] + '\n{\n    // This build exposes only the built-in GTA VI library frontend.\n    return {};\n}' + text[end:])

path = src/'src/millennium.cc'
text = path.read_text(encoding='utf8')
write(path, text.replace('    this->check_for_updates();', '    // This local build is updated explicitly by its installer.'))

path = src/'src/typescript/frontend/patcher/Dispatch.ts'
text = path.read_text(encoding='utf8')
write(path, text.replace("import { settingsManager } from '../utils/settings-manager';",
    """import { ffi } from '@steambrew/sdk';
const preferences = ffi<[], {general:{injectCSS:boolean,injectJavascript:boolean}}>('Core_GetBackendConfig')();
const settingsManager = { whenReady: () => preferences };"""))
write(path, path.read_text(encoding='utf8').replace("('core','Core_GetBackendConfig')()", "('Core_GetBackendConfig')()"))

# Rollup resolves modules to the physical drive. Use the same path for its working directory.
path = src/'scripts/cmake/typescript_build.cmake'
text = path.read_text(encoding='utf8')
if 'GTA6_PHYSICAL_DIR' not in text:
    text = 'execute_process(COMMAND node -p "require(\'fs\').realpathSync.native(process.argv[1])" "${DIR}" OUTPUT_VARIABLE GTA6_PHYSICAL_DIR OUTPUT_STRIP_TRAILING_WHITESPACE COMMAND_ERROR_IS_FATAL ANY)\n' + text
    write(path, text.replace('WORKING_DIRECTORY "${DIR}"', 'WORKING_DIRECTORY "${GTA6_PHYSICAL_DIR}"'))

# Keep repository-relative diagnostic locations. Force constant evaluation so
# the compiler never needs a copy of the developer's __FILE__ string at runtime.
path = src/'src/include/millennium/logger.h'
text = path.read_text(encoding='utf8')
if 'GTA6_SOURCE_LOCATION' not in text:
    pos = text.index('class logger_base')
    text = text[:pos] + """#define GTA6_SOURCE_LOCATION []() { \\
    static constexpr auto location = []() { \\
        constexpr auto normalized = __sanitize_nt(__FILE__); \\
        std::string_view full(normalized.data()); \\
        auto start = full.rfind("/src/"); \\
        if (start == std::string_view::npos) start = full.find_last_of('/'); \\
        std::array<char, 1024> out{}; \\
        full.substr(start == std::string_view::npos ? 0 : start).copy(out.data(), out.size() - 1); \\
        return out; \\
    }(); \\
    return location.data(); \\
}()
""" + text[pos:]
    text = text.replace('__get_source_loc(__sanitize_nt(__FILE__).data()).data()', 'GTA6_SOURCE_LOCATION')
    text = text.replace('__sanitize_nt(__FILE__).data()', 'GTA6_SOURCE_LOCATION')
    text = text.replace('__get_source_loc(file).data()', 'file')
    write(path,text)

path = src/'src/typescript/sdk/rollup.config.js'
write(path, path.read_text(encoding='utf8').replace('sourcemap: true,','sourcemap: false,'))
path = src/'scripts/cmake/generate_virtfs.cmake'
write(path, path.read_text(encoding='utf8').replace('sdk/build/chunks/*"', 'sdk/build/chunks/*.js"'))
