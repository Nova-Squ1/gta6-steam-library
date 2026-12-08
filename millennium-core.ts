// Fixed-theme entry for the Millennium v3.7.0 frontend build.
// The upstream dispatcher retains the user's CSS and JavaScript preferences.
import { Millennium } from '@steambrew/sdk';
import { DOMModifier, constructThemePath } from './patcher/Dispatch';

const assets = 'GTA6-Library-Local';

async function loadLibrary(popup: any) {
    if (!popup?.window?.document || !['Steam', 'Steam Games List'].includes(popup.title)) return;
    const document = popup.window.document;
    await DOMModifier.AddStyleSheet(document, constructThemePath(assets, 'library.css'));
    await DOMModifier.AddJavaScript(document, constructThemePath(assets, 'library.js'));
}

export default function PluginMain() {
    Millennium.AddWindowCreateHook?.(loadLibrary);
    for (const popup of g_PopupManager.GetPopups()) void loadLibrary(popup);
}
