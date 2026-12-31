import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { openPath, openUrl } from "@tauri-apps/plugin-opener";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ChevronDown, Download, Folder, Image as ImageIcon, List, ListTree, LoaderCircle, Maximize2, Minimize2, RefreshCw, RotateCcw, Star, type LucideIcon } from "lucide-react";
import { mountPhotoPreview, showPhotoPreview, type PreviewItem } from "./photo-preview";
import {
  mountPlatformPicker,
  showPlatformPicker,
  type PlatformFrame,
  type TargetPlatform,
} from "./platform-picker";
import { mountSliceExportPanel, showSliceExportPanel } from "./slice-export-panel";
import { mountSidebarToggle } from "./sidebar-toggle";
import {
  mountMcpLinkButton,
  showMcpLinkButton,
  showMcpRefreshState,
  type McpLinkTarget,
} from "./mcp-link-button";

type CaptureProgress = {
  captureId: string;
  stage: string;
  message: string;
  percent: number;
};

function iconMarkup(icon: LucideIcon, className: string): string {
  return renderToStaticMarkup(createElement(icon, { className, "aria-hidden": true }));
}

type CaptureFailure = {
  captureId: string;
  message: string;
};

type BrowserCaptureRequested = {
  captureId: string;
  sourceUrl: string;
};

type BrowserExtensionInstallResult = {
  extensionPath: string;
  extensionId: string;
  configuredBrowsers: string[];
};

type BrowserExtensionStatus = {
  browser: string;
  installed: boolean;
  enabled: boolean;
  autoCaptureReady: boolean;
  nativeHostInstalled: boolean;
  connected: boolean;
  versionCurrent: boolean;
  extensionVersion: string | null;
};

type BrowserExtensionHeartbeat = {
  browser: string;
  extensionVersion: string;
};

type CaptureMethod = "browser" | "webview";

type DesignCommentReply = {
  id: string;
  author: string;
  content: string;
  createdAt: string | null;
};

type DesignComment = {
  id: string;
  index: number;
  author: string;
  content: string;
  createdAt: string | null;
  resolved: boolean;
  x: number | null;
  y: number | null;
  sourceWidth: number | null;
  sourceHeight: number | null;
  versionId: string | null;
  versionName: string | null;
  targetId: string | null;
  targetType: string | null;
  replies: DesignCommentReply[];
};

type CapturedDesign = {
  id: string;
  name: string;
  groupId?: string | null;
  width: number | null;
  height: number | null;
  positionX?: number | null;
  positionY?: number | null;
  coordinateSpace?: PlatformFrame | null;
  updateTime: string | null;
  hasComment: boolean;
  comments: DesignComment[];
  remoteUrl: string;
  localPath: string | null;
  error: string | null;
  layers?: InspectableLayer[];
  slices?: CapturedSlice[];
  sliceDownloadedCount?: number;
  sliceFailedCount?: number;
  sliceTotalCount?: number;
  slicesComplete?: boolean;
};

type CapturedSlice = {
  skipped?: boolean;
  id: string;
  name: string;
  width: number | null;
  height: number | null;
  remoteUrl: string;
  outputFormat: string;
  outputScale: number;
  outputDir: string;
  localPath: string | null;
  error: string | null;
};

type LayerFrame = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type LayerRadius = {
  topLeft?: number;
  topRight?: number;
  bottomRight?: number;
  bottomLeft?: number;
};

type LayerPaint = {
  paintType: string;
  color: string | null;
  token: string | null;
  opacity: number;
  gradientStops?: LayerGradientStop[];
};

type LayerGradientStop = {
  position: number;
  color: string | null;
  opacity: number;
};

type LayerBorder = {
  lineAlignment?: string | null;
  width: number;
  style: string;
  color: string | null;
  token: string | null;
  opacity: number;
};

type LayerShadow = {
  shadowType: string;
  color: string | null;
  offsetX: number;
  offsetY: number;
  blur: number;
  spread: number;
};

type LayerBlur = {
  blurType: string;
  radius: number;
};

type LayerTextStyle = {
  content: string;
  from: number | null;
  to: number | null;
  fontFamily: string | null;
  postScriptName: string | null;
  fontStyle: string | null;
  fontSize: number | null;
  fontWeight: number | null;
  alignment: string | null;
  verticalAlignment: string | null;
  lineHeight: number | null;
  lineHeightUnit: string | null;
  letterSpacing: number | null;
  letterSpacingUnit: string | null;
  color: string | null;
  token: string | null;
};

type LayerText = {
  content: string;
  fontFamily: string | null;
  fontSize: number | null;
  fontWeight: number | null;
  alignment: string | null;
  lineHeight: number | null;
  letterSpacing: number | null;
  color: string | null;
  token: string | null;
  styles?: LayerTextStyle[];
};

type InspectableLayer = {
  id: string;
  parentId: string | null;
  name: string;
  layerType: string;
  depth: number;
  order: number;
  frame: LayerFrame | null;
  opacity: number;
  rotation: number;
  visible: boolean;
  passThrough?: boolean;
  radius: LayerRadius;
  fills: LayerPaint[];
  borders: LayerBorder[];
  shadows: LayerShadow[];
  blurs: LayerBlur[];
  text: LayerText | null;
  isAsset: boolean;
  hasSlice: boolean;
};

type CaptureResult = {
  captureId: string;
  dataVersion?: number;
  capturedAt: number;
  sourceUrl: string;
  resolvedUrl: string;
  teamId: string;
  projectId: string;
  projectName: string;
  outputDir: string;
  downloadedCount: number;
  failedCount: number;
  designs: CapturedDesign[];
  rawMetadata?: unknown[];
  slices: CapturedSlice[];
  sliceDownloadedCount: number;
  sliceFailedCount: number;
  sliceTotalCount?: number;
  slicesComplete?: boolean;
  layers?: InspectableLayer[];
};

type CaptureAttempt = {
  key: string;
  sourceUrl: string;
  captureId: string | null;
  status: "capturing" | "failed";
  message: string;
  percent: number;
  updatedAt: number;
};

type LinkHistoryEntry = {
  title: string;
  url: string;
  updatedAt: number;
};

type HistoryEntry =
  | { key: string; updatedAt: number; capture: CaptureResult; attempt?: never }
  | { key: string; updatedAt: number; capture?: never; attempt: CaptureAttempt };

const captureForm = document.querySelector<HTMLFormElement>("#capture-form")!;
const urlInput = document.querySelector<HTMLInputElement>("#lanhu-url")!;
const linkHistory = document.querySelector<HTMLElement>("#link-history")!;
const captureButton = document.querySelector<HTMLButtonElement>("#capture-button")!;
const cancelButton = document.querySelector<HTMLButtonElement>("#cancel-button")!;
const captureMethodButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-capture-method]")];
const browserConnectionState = document.querySelector<HTMLElement>("#browser-connection-state")!;
const fieldError = document.querySelector<HTMLElement>("#field-error")!;
const progressPanel = document.querySelector<HTMLElement>("#progress-panel")!;
const progressMessage = document.querySelector<HTMLElement>("#progress-message")!;
const progressValue = document.querySelector<HTMLElement>("#progress-value")!;
const progressBar = document.querySelector<HTMLElement>("#progress-bar")!;
const appStatus = document.querySelector<HTMLElement>("#app-status")!;
const statusLogPanel = document.querySelector<HTMLElement>("#status-log-panel")!;
const statusLogList = document.querySelector<HTMLElement>("#status-log-list")!;
const clearStatusLogButton = document.querySelector<HTMLButtonElement>("#clear-status-log")!;
const statusLogs: { time: number; label: string; tone: string }[] = [];
const installBrowserExtensionButton = document.querySelector<HTMLButtonElement>("#install-browser-extension-button")!;
const installPluginButton = document.querySelector<HTMLButtonElement>("#install-plugin-button")!;
const configureSkillButton = document.querySelector<HTMLButtonElement>("#configure-skill-button")!;
const clearCacheButton = document.querySelector<HTMLButtonElement>("#clear-cache-button")!;
const historyCount = document.querySelector<HTMLElement>("#history-count")!;
const historyList = document.querySelector<HTMLElement>("#history-list")!;
const pageListPanel = document.querySelector<HTMLElement>("#page-list-panel")!;
const pageFilterInput = document.querySelector<HTMLInputElement>("#page-filter-input")!;
const pageListRefreshButton = document.querySelector<HTMLButtonElement>("#page-list-refresh")!;
const pageListModeButton = document.querySelector<HTMLButtonElement>("#page-list-mode")!;
const pageList = document.querySelector<HTMLElement>("#page-list")!;
const pageListToggle = document.querySelector<HTMLButtonElement>("#page-list-toggle")!;
const sidebar = document.querySelector<HTMLElement>("#sidebar")!;
const sidebarSurface = document.querySelector<HTMLElement>("#sidebar-surface")!;
const sidebarResizeHandle = document.querySelector<HTMLElement>("#sidebar-resize-handle")!;
const sidebarToggleRoot = document.querySelector<HTMLElement>("#sidebar-toggle-root")!;
const resultMeta = document.querySelector<HTMLElement>("#result-meta")!;
const emptyState = document.querySelector<HTMLElement>("#empty-state")!;
const designInspector = document.querySelector<HTMLElement>("#design-inspector")!;
const inspectorDetails = document.querySelector<HTMLElement>("#inspector-details")!;
const platformPickerRoot = document.querySelector<HTMLElement>("#platform-picker-root")!;
const mcpLinkRoot = document.querySelector<HTMLElement>("#mcp-link-root")!;
const canvasTitle = document.querySelector<HTMLElement>("#canvas-title")!;
const zoomOutButton = document.querySelector<HTMLButtonElement>("#zoom-out-button")!;
const zoomInButton = document.querySelector<HTMLButtonElement>("#zoom-in-button")!;
const zoomInput = document.querySelector<HTMLInputElement>("#zoom-input")!;
const artboardScroll = document.querySelector<HTMLElement>("#artboard-scroll")!;
const artboardWrap = document.querySelector<HTMLElement>("#artboard-wrap")!;
const artboardImage = document.querySelector<HTMLImageElement>("#artboard-image")!;
const designOverview = document.querySelector<HTMLElement>("#design-overview")!;
const canvasActions = document.querySelector<HTMLElement>(".canvas-actions")!;
const canvasBackButton = document.querySelector<HTMLButtonElement>("#canvas-back")!;
const sliceOutlines = document.querySelector<HTMLElement>("#slice-outlines")!;
const commentMarkers = document.querySelector<HTMLElement>("#comment-markers")!;
const commentPopover = document.querySelector<HTMLElement>("#comment-popover")!;
const layerHighlight = document.querySelector<HTMLElement>("#layer-highlight")!;
const layerHighlightWidth = document.querySelector<HTMLElement>("#layer-highlight-width")!;
const layerHighlightHeight = document.querySelector<HTMLElement>("#layer-highlight-height")!;
const layerMeasurements = document.querySelector<HTMLElement>("#layer-measurements")!;
const layerDetails = document.querySelector<HTMLElement>("#layer-details")!;
const sliceExportRoot = document.querySelector<HTMLElement>("#slice-export-root")!;
const deleteConfirmDialog = document.querySelector<HTMLDialogElement>("#delete-confirm-dialog")!;
const deleteConfirmTitle = document.querySelector<HTMLElement>("#delete-confirm-title")!;
const deleteConfirmMessage = document.querySelector<HTMLElement>("#delete-confirm-message")!;
const deleteConfirmError = document.querySelector<HTMLElement>("#delete-confirm-error")!;
const deleteCancelButton = document.querySelector<HTMLButtonElement>("#delete-cancel-button")!;
const deleteConfirmButton = document.querySelector<HTMLButtonElement>("#delete-confirm-button")!;
const updateIndicator = document.querySelector<HTMLButtonElement>("#update-indicator")!;
const browserExtensionDialog = document.querySelector<HTMLDialogElement>("#browser-extension-dialog")!;
const browserExtensionPath = document.querySelector<HTMLElement>("#browser-extension-path")!;
const copyBrowserExtensionPathButton = document.querySelector<HTMLButtonElement>("#copy-browser-extension-path-button")!;
const browserExtensionBrowsers = document.querySelector<HTMLElement>("#browser-extension-browsers")!;
const browserExtensionBrowser = document.querySelector<HTMLSelectElement>("#browser-extension-browser")!;
const openBrowserExtensionManagerButton = document.querySelector<HTMLButtonElement>("#open-browser-extension-manager-button")!;
const openBrowserExtensionFolderButton = document.querySelector<HTMLButtonElement>("#open-browser-extension-folder-button")!;
const browserExtensionDoneButton = document.querySelector<HTMLButtonElement>("#browser-extension-done-button")!;
const browserExtensionError = document.querySelector<HTMLElement>("#browser-extension-error")!;
const skillDialog = document.querySelector<HTMLDialogElement>("#skill-dialog")!;
const permissionDialog = document.querySelector<HTMLDialogElement>("#permission-dialog")!;
const permissionDialogClose = document.querySelector<HTMLButtonElement>("#permission-dialog-close")!;
const permissionDialogConfirm = document.querySelector<HTMLButtonElement>("#permission-dialog-confirm")!;
permissionDialogClose.addEventListener("click", () => permissionDialog.close());
permissionDialogConfirm.addEventListener("click", () => permissionDialog.close());

function showPermissionDialog(message: string) {
  const lower = message.toLowerCase();
  if (!lower.includes("permission") && !message.includes("无权访问该项目") && !message.includes("无协作席位")) return;
  if (!permissionDialog.open) permissionDialog.show();
}
const skillDialogClose = document.querySelector<HTMLButtonElement>("#skill-dialog-close")!;
const skillDialogPath = document.querySelector<HTMLElement>("#skill-dialog-path")!;
const skillDialogError = document.querySelector<HTMLElement>("#skill-dialog-error")!;
const openSkillFolderButton = document.querySelector<HTMLButtonElement>("#open-skill-folder-button")!;
const addSkillButton = document.querySelector<HTMLButtonElement>("#add-skill-button")!;
const addCustomSkillButton = document.querySelector<HTMLButtonElement>("#add-custom-skill-button")!;
const skillList = document.querySelector<HTMLElement>("#skill-list")!;
const skillProjectCurrent = document.querySelector<HTMLElement>("#skill-project-current")!;
const skillDeleteDialog = document.querySelector<HTMLDialogElement>("#skill-delete-dialog")!;
const skillDeleteMessage = document.querySelector<HTMLElement>("#skill-delete-message")!;
const skillDeleteCancel = document.querySelector<HTMLButtonElement>("#skill-delete-cancel")!;
const skillDeleteConfirm = document.querySelector<HTMLButtonElement>("#skill-delete-confirm")!;
const customSkillNameInput = document.querySelector<HTMLInputElement>("#custom-skill-name")!;
const customSkillDialog = document.querySelector<HTMLDialogElement>("#custom-skill-dialog")!;
const customSkillError = document.querySelector<HTMLElement>("#custom-skill-error")!;
const customSkillCancelButton = document.querySelector<HTMLButtonElement>("#custom-skill-cancel-button")!;
const skillEditorDialog = document.querySelector<HTMLDialogElement>("#skill-editor-dialog")!;
const skillEditorInput = document.querySelector<HTMLTextAreaElement>("#skill-editor-input")!;
const skillEditorError = document.querySelector<HTMLElement>("#skill-editor-error")!;
const skillEditorClose = document.querySelector<HTMLButtonElement>("#skill-editor-close")!;
const skillEditorCancel = document.querySelector<HTMLButtonElement>("#skill-editor-cancel")!;
const skillEditorSave = document.querySelector<HTMLButtonElement>("#skill-editor-save")!;
const skillEditorLocal = document.querySelector<HTMLButtonElement>("#skill-editor-local")!;
const skillEditorFullscreen = document.querySelector<HTMLButtonElement>("#skill-editor-fullscreen")!;
skillEditorFullscreen.innerHTML = iconMarkup(Maximize2, "skill-editor-fullscreen-icon");
let editingSkillPath: string | null = null;
const previewRoot = document.querySelector<HTMLElement>("#preview-root")!;
const buildInfo = document.querySelector<HTMLElement>("#build-info")!;

urlInput.addEventListener("focus", () => {
  window.setTimeout(() => {
    if (document.activeElement === urlInput) urlInput.select();
  }, 0);
  renderLinkHistory();
});
urlInput.addEventListener("input", updateCaptureButtonState);

buildInfo.textContent = `v${__APP_VERSION__} · ${__BUILD_MODE__}`;
buildInfo.dataset.buildMode = __BUILD_MODE__;

const CURRENT_CAPTURE_VERSION = 4;
let activeCaptureId: string | null = null;
const replacementCaptureIds = new Map<string, string>();
let selectedCapture: CaptureResult | null = null;
let selectedLayerId: string | null = null;
let selectedCommentId: string | null = null;
let hoveredLayerId: string | null = null;
let selectedDesignId: string | null = null;
let selectedDesignName: string | null = null;
let selectedDesignCaptureId: string | null = null;
let selectedPageMenuId: string | null = null;
let pendingDesignSelection: { id: string; name: string } | null = null;
let pageGroupCollapsed = false;
let overviewZoom = 100;
let overviewGroupId: string | null = null;
let pageFilterQuery = "";
const PAGE_VIEW_MODE_STORAGE_KEY = "designbridge.page-view-mode.v1";
let pageViewMode: "flat" | "grouped" = storedValue(PAGE_VIEW_MODE_STORAGE_KEY) === "flat" ? "flat" : "grouped";
const expandedPageGroups = new Set<string>();
const activeGroupDownloads = new Set<string>();
const activeDesignDownloads = new Set<string>();
let pageGroupStateKey: string | null = null;
let selectedPlatform: TargetPlatform = "android";
let hitStack: { captureId: string; x: number; y: number } | null = null;
let panState: {
  pointerId: number;
  startX: number;
  startY: number;
  panX: number;
  panY: number;
  moved: boolean;
} | null = null;
let canvasZoom = 100;
let canvasPanX = 0;
let canvasPanY = 0;
let history: CaptureResult[] = [];
let captureAttempts: CaptureAttempt[] = [];
let activeCaptureKey: string | null = null;
let activeCurrentPageRefreshKey: string | null = null;
let selectedHistoryKey: string | null = null;
let pendingDeleteCaptureId: string | null = null;
let pendingDeleteDesigns: { projectId: string; designIds: string[]; title: string; deleteCapture?: boolean } | null = null;
let pendingPageRecapture: { collectionUrl: string; designId: string; designName: string } | null = null;
let pendingClearCache = false;
let pendingClearAllLocalData = false;
let inspectorFitFrame = 0;
let sidebarResizeState: { pointerId: number; startX: number; width: number } | null = null;
let installedBrowserExtensionPath: string | null = null;

const MIN_CANVAS_ZOOM = 4;
const MAX_CANVAS_ZOOM = 400;
const CANVAS_ZOOM_STEP = 16;
const CANVAS_VIEWPORT_STORAGE_KEY = "designbridge.canvas.viewport.v2";
const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 420;
const SIDEBAR_WIDTH_STORAGE_KEY = "designbridge.sidebar.width";
const SIDEBAR_COLLAPSED_STORAGE_KEY = "designbridge.sidebar.collapsed";
const CAPTURE_ATTEMPTS_STORAGE_KEY = "designbridge.capture.attempts";
const HISTORY_SELECTED_KEY_STORAGE_KEY = "designbridge.history.selected-key";
const HISTORY_SCROLL_TOP_STORAGE_KEY = "designbridge.history.scroll-top";
const LINK_HISTORY_STORAGE_KEY = "designbridge.link-history.v2";
const CAPTURE_METHOD_STORAGE_KEY = "designbridge.capture.method";
const BROWSER_STORAGE_KEY = "designbridge.browser";
let sidebarWidth = storedNumber(SIDEBAR_WIDTH_STORAGE_KEY, MIN_SIDEBAR_WIDTH);
let sidebarCollapsed = storedValue(SIDEBAR_COLLAPSED_STORAGE_KEY) === "true";
let captureMethod: CaptureMethod = storedValue(CAPTURE_METHOD_STORAGE_KEY) === "browser" ? "browser" : "webview";
let showingAllSlices = false;
let linkHistoryEntries: LinkHistoryEntry[] = loadLinkHistory();
let favoriteDesignKeys = loadFavoriteDesignKeys();

function loadCanvasViewport(key: string): { zoom: number; panX: number; panY: number; initialized: boolean } {
  try {
    const value = JSON.parse(storedValue(key) || "null");
    if (!value || typeof value !== "object") throw new Error("invalid viewport");
    const zoom = Number(value.zoom);
    const panX = Number(value.panX);
    const panY = Number(value.panY);
    return {
      zoom: Number.isFinite(zoom) ? Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, zoom)) : 100,
      panX: Number.isFinite(panX) ? panX : 0,
      panY: Number.isFinite(panY) ? panY : 0,
      initialized: Number.isFinite(panX) && Number.isFinite(panY),
    };
  } catch {
    return { zoom: 100, panX: 0, panY: 0, initialized: false };
  }
}

// The old shared viewport is a read-only starting point for untouched pages.
let initialCanvasViewport = loadCanvasViewport(CANVAS_VIEWPORT_STORAGE_KEY);
let activeViewportKey: string | null = null;
let canvasPositionInitialized = false;

function pageViewportKey(capture: CaptureResult, design: CapturedDesign): string {
  const project = capture.projectId || captureSourceKey(capture.sourceUrl);
  return `designbridge.canvas.viewport.v3:${JSON.stringify([project, design.id])}`;
}

function restoreCanvasViewport(capture: CaptureResult, design: CapturedDesign) {
  activeViewportKey = pageViewportKey(capture, design);
  canvasActions.classList.remove("hidden");
  artboardWrap.classList.remove("hidden");
  canvasBackButton.classList.toggle("hidden", capture.designs.length <= 1);
  const stored = loadCanvasViewport(activeViewportKey);
  const viewport = stored.initialized ? stored : initialCanvasViewport;
  canvasZoom = viewport.zoom;
  canvasPanX = viewport.panX;
  canvasPanY = viewport.panY;
  canvasPositionInitialized = viewport.initialized;
  panState = null;
  artboardImage.classList.remove("is-panning");
  applyCanvasZoom();
  if (!canvasPositionInitialized && design.coordinateSpace) centerCanvas();
  else applyCanvasPan();
}

function persistCanvasViewport() {
  if (!activeViewportKey || !designOverview.classList.contains("hidden")) return;
  canvasPositionInitialized = true;
  storeValue(activeViewportKey, JSON.stringify({ zoom: canvasZoom, panX: canvasPanX, panY: canvasPanY }));
}

function loadFavoriteDesignKeys(): Set<string> {
  const migrationKey = "designbridge.favorite-pages.v2-migrated";
  if (storedValue(migrationKey) !== "true") {
    // Older builds automatically favorited pages when opening a Lanhu link.
    // Those entries are indistinguishable from manual favorites, so clear
    // them once after upgrading to manual-only favorites.
    storeValue("designbridge.favorite-pages", "[]");
    storeValue(migrationKey, "true");
    return new Set();
  }
  try {
    const values = JSON.parse(storedValue("designbridge.favorite-pages") || "[]");
    return new Set(Array.isArray(values) ? values.filter((value): value is string => typeof value === "string") : []);
  } catch {
    return new Set();
  }
}

function loadLinkHistory(): LinkHistoryEntry[] {
  const raw = storedValue(LINK_HISTORY_STORAGE_KEY);
  if (!raw) return [];
  try {
    const entries = JSON.parse(raw) as LinkHistoryEntry[];
    return entries
      .filter((entry) =>
        typeof entry?.title === "string"
        && typeof entry?.url === "string"
        && typeof entry?.updatedAt === "number",
      )
      .filter((entry) => !isSinglePageSource(entry.url))
      .slice(0, 20);
  } catch {
    return [];
  }
}

function persistLinkHistory() {
  storeValue(LINK_HISTORY_STORAGE_KEY, JSON.stringify(linkHistoryEntries));
}

function designFavoriteKey(capture: CaptureResult, design: CapturedDesign): string {
  return `${capture.projectId}:${design.id}`;
}

function isDesignFavorite(capture: CaptureResult, design: CapturedDesign): boolean {
  return favoriteDesignKeys.has(designFavoriteKey(capture, design));
}

function persistFavoriteDesigns() {
  storeValue("designbridge.favorite-pages", JSON.stringify([...favoriteDesignKeys]));
}

function toggleDesignFavorite(capture: CaptureResult, designId: string, designName?: string) {
  const design = capture.designs.find((item) => item.id === designId && (!designName || item.name === designName));
  if (!design) return;
  const key = designFavoriteKey(capture, design);
  if (favoriteDesignKeys.has(key)) favoriteDesignKeys.delete(key);
  else favoriteDesignKeys.add(key);
  persistFavoriteDesigns();
  renderHistory();
  renderPageList(selectedCapture);
}

function linkHistoryTitle(url: string): string {
  const capture = history.find((item) => captureSourceKey(item.sourceUrl) === captureSourceKey(url));
  if (!capture) return "蓝湖设计稿";
  const imageId = sourceImageId(url);
  return capture.designs.find((design) => design.id === imageId)?.name || capture.projectName;
}

function rememberLinkHistoryUrl(url: string) {
  const entry: LinkHistoryEntry = {
    title: linkHistoryTitle(url),
    url,
    updatedAt: Date.now(),
  };
  linkHistoryEntries = [entry, ...linkHistoryEntries.filter((item) => item.url !== url)].slice(0, 20);
  persistLinkHistory();
}

function renderLinkHistory() {
  if (!linkHistoryEntries.length || document.activeElement !== urlInput) {
    linkHistory.classList.add("hidden");
    linkHistory.replaceChildren();
    return;
  }
  linkHistory.classList.remove("hidden");
  linkHistory.innerHTML = `
    <div class="link-history-heading">
      <span>历史记录</span>
      <button class="link-history-clear" type="button" data-clear-link-history>清除记录</button>
    </div>
    ${linkHistoryEntries.map((entry) => `
      <div class="link-history-item">
        <button class="link-history-select" type="button" role="option" data-link-history-url="${escapeHtml(entry.url)}">
          <strong>${escapeHtml(entry.title)}</strong>
          <span>${escapeHtml(entry.url)}</span>
        </button>
        <button class="link-history-delete" type="button" data-delete-link-history-url="${escapeHtml(entry.url)}"
          aria-label="删除 ${escapeHtml(entry.title)}" title="删除记录">×</button>
      </div>
    `).join("")}
  `;
}

linkHistory.addEventListener("mousedown", (event) => {
  event.preventDefault();
});

linkHistory.addEventListener("click", (event) => {
  const clearTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-clear-link-history]");
  if (clearTarget) {
    linkHistoryEntries = [];
    persistLinkHistory();
    renderLinkHistory();
    return;
  }
  const deleteTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-delete-link-history-url]");
  if (deleteTarget) {
    const url = deleteTarget.dataset.deleteLinkHistoryUrl;
    if (url) {
      linkHistoryEntries = linkHistoryEntries.filter((entry) => entry.url !== url);
      persistLinkHistory();
      renderLinkHistory();
    }
    return;
  }
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-link-history-url]");
  if (!target) return;
  urlInput.value = target.dataset.linkHistoryUrl || "";
  updateCaptureButtonState();
  linkHistory.classList.add("hidden");
});

document.addEventListener("pointerdown", (event) => {
  if (event.target instanceof Node && !captureForm.contains(event.target)) {
    linkHistory.classList.add("hidden");
  }
});

mountPhotoPreview(previewRoot);
mountPlatformPicker(platformPickerRoot, changeTargetPlatform);
mountSliceExportPanel(sliceExportRoot);
pageListRefreshButton.innerHTML = iconMarkup(RefreshCw, "page-list-refresh-icon");
mountMcpLinkButton(mcpLinkRoot, refreshSelectedDesign);
mountSidebarToggle(sidebarToggleRoot, {
  collapsed: sidebarCollapsed,
  onChange: setSidebarCollapsed,
});
applySidebarState();

const storedBrowser = storedValue(BROWSER_STORAGE_KEY);
if (["chrome", "edge", "brave", "chromium"].includes(storedBrowser || "")) {
  browserExtensionBrowser.value = storedBrowser!;
}

function setCaptureMethod(method: CaptureMethod, persist = true) {
  const selected = captureMethodButtons.find((button) => button.dataset.captureMethod === method);
  if (selected?.classList.contains("hidden")) method = "webview";
  captureMethod = method;
  captureMethodButtons.forEach((button) => {
    const active = button.dataset.captureMethod === method;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-checked", String(active));
  });
  installBrowserExtensionButton.classList.toggle("hidden", method !== "browser");
  if (persist) storeValue(CAPTURE_METHOD_STORAGE_KEY, method);
}

setCaptureMethod(captureMethod, false);

function storedValue(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storedNumber(key: string, fallback: number): number {
  const value = Number(storedValue(key));
  return Number.isFinite(value) ? value : fallback;
}

function storeValue(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The panel still works when storage is unavailable.
  }
}

function removeStoredValue(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // The panel still works when storage is unavailable.
  }
}

type AppUpdateInfo = {
  available: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
  downloadUrl: string;
  releaseName: string;
};

async function checkForUpdates() {
  try {
    const update = await invoke<AppUpdateInfo>("check_for_update");
    if (!update.available) return;
    updateIndicator.title = `${update.releaseName || "发现新的 DesignBridge 版本"}（v${update.latestVersion}）`;
    updateIndicator.onclick = () => {
      void openUrl(update.downloadUrl || update.releaseUrl);
    };
    updateIndicator.classList.remove("hidden");
  } catch (error) {
    console.warn("版本检查失败", error);
  }
}

function captureSourceKey(sourceUrl: string): string {
  try {
    const url = new URL(sourceUrl);
    const params = new URLSearchParams(url.search);
    const hashQueryIndex = url.hash.indexOf("?");
    if (hashQueryIndex >= 0) {
      const hashParams = new URLSearchParams(url.hash.slice(hashQueryIndex + 1));
      hashParams.forEach((value, key) => {
        if (!params.has(key)) params.set(key, value);
      });
    }

    const projectId = params.get("project_id") || params.get("pid");
    const imageId = params.get("image_id");
    const singlePageSuffix = isSinglePageParams(params) ? ":single" : "";
    if (projectId && imageId) return `lanhu:${projectId.toLowerCase()}:${imageId.toLowerCase()}${singlePageSuffix}`;
    if (imageId) return `lanhu:image:${imageId.toLowerCase()}${singlePageSuffix}`;

    url.hostname = url.hostname.toLowerCase();
    url.searchParams.delete("fromEditor");
    return `url:${url.toString()}`;
  } catch {
    return `url:${sourceUrl.trim()}`;
  }
}

function isSinglePageSource(sourceUrl: string): boolean {
  try {
    const url = new URL(sourceUrl);
    const hashQueryIndex = url.hash.indexOf("?");
    const params = new URLSearchParams(hashQueryIndex >= 0 ? url.hash.slice(hashQueryIndex + 1) : url.search);
    return isSinglePageParams(params);
  } catch {
    return false;
  }
}

function isSinglePageParams(params: URLSearchParams): boolean {
  const imageId = params.get("image_id");
  const hasChild = Boolean(params.get("child"));
  const type = params.get("type");
  return params.get("designbridge_single_page") === "1"
    || type === "image"
    || Boolean(imageId && !hasChild && !isCollectionType(type));
}

function isCollectionType(type: string | null): boolean {
  return type === "set" || type === "sectionImageChange";
}

function designMcpLink(capture: CaptureResult, design: CapturedDesign, nodeId: string | null = null): string {
  const link = `designbridge://design/${encodeURIComponent(capture.projectId)}/${encodeURIComponent(design.id)}`;
  if (!nodeId) return link;

  const query = new URLSearchParams();
  query.set("node-id", nodeId);
  return `${link}?${query.toString()}`;
}

function designMcpTarget(
  capture: CaptureResult,
  design: CapturedDesign,
  layer: InspectableLayer | null = null,
): McpLinkTarget {
  return {
    link: designMcpLink(capture, design, layer?.id || null),
    layerName: layer?.name || null,
  };
}

function loadCaptureAttempts(): CaptureAttempt[] {
  const stored = storedValue(CAPTURE_ATTEMPTS_STORAGE_KEY);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored) as unknown;
    if (!Array.isArray(parsed)) return [];
    const attempts = parsed.flatMap((value): CaptureAttempt[] => {
      if (!value || typeof value !== "object") return [];
      const item = value as Partial<CaptureAttempt>;
      if (typeof item.sourceUrl !== "string" || !item.sourceUrl.trim()) return [];
      const wasCapturing = item.status === "capturing";
      return [{
        key: captureSourceKey(item.sourceUrl),
        sourceUrl: item.sourceUrl,
        captureId: typeof item.captureId === "string" ? item.captureId : null,
        status: "failed",
        message: wasCapturing
          ? "上次抓取未完成，可重试"
          : typeof item.message === "string" && item.message
            ? item.message
            : "抓取失败，可重试",
        percent: Number.isFinite(item.percent) ? Math.max(0, Math.min(100, Number(item.percent))) : 0,
        updatedAt: Number.isFinite(item.updatedAt) ? Number(item.updatedAt) : Date.now(),
      }];
    });
    return attempts.filter(
      (attempt, index) => attempts.findIndex((candidate) => candidate.key === attempt.key) === index,
    );
  } catch {
    return [];
  }
}

function persistCaptureAttempts() {
  storeValue(CAPTURE_ATTEMPTS_STORAGE_KEY, JSON.stringify(captureAttempts));
}

function setSelectedHistoryKey(key: string | null) {
  selectedHistoryKey = key;
  if (key) storeValue(HISTORY_SELECTED_KEY_STORAGE_KEY, key);
  else removeStoredValue(HISTORY_SELECTED_KEY_STORAGE_KEY);
}

captureAttempts = loadCaptureAttempts();
selectedHistoryKey = storedValue(HISTORY_SELECTED_KEY_STORAGE_KEY);
persistCaptureAttempts();

function clampSidebarWidth(width: number): number {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, width));
}

function applySidebarWidth(width: number, persist = false) {
  sidebarWidth = clampSidebarWidth(width);
  sidebar.style.setProperty("--sidebar-width", `${sidebarWidth}px`);
  sidebarResizeHandle.setAttribute("aria-valuemin", String(MIN_SIDEBAR_WIDTH));
  sidebarResizeHandle.setAttribute("aria-valuemax", String(MAX_SIDEBAR_WIDTH));
  sidebarResizeHandle.setAttribute("aria-valuenow", String(Math.round(sidebarWidth)));
  if (persist) storeValue(SIDEBAR_WIDTH_STORAGE_KEY, String(Math.round(sidebarWidth)));
}

function applySidebarState() {
  applySidebarWidth(sidebarWidth);
  sidebar.classList.toggle("is-collapsed", sidebarCollapsed);
  sidebarSurface.inert = sidebarCollapsed;
  sidebarSurface.setAttribute("aria-hidden", String(sidebarCollapsed));
  sidebarResizeHandle.tabIndex = sidebarCollapsed ? -1 : 0;
}

function setSidebarCollapsed(collapsed: boolean) {
  sidebarCollapsed = collapsed;
  applySidebarState();
  storeValue(SIDEBAR_COLLAPSED_STORAGE_KEY, String(collapsed));
}

function fitInspectorToViewport() {
  inspectorFitFrame = 0;
  if (designInspector.classList.contains("hidden")) return;
  const top = Math.max(76, designInspector.getBoundingClientRect().top);
  const availableHeight = Math.max(280, window.innerHeight - top - 20);
  designInspector.style.height = `${availableHeight}px`;
}

function scheduleInspectorFit() {
  if (inspectorFitFrame) return;
  inspectorFitFrame = window.requestAnimationFrame(fitInspectorToViewport);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;",
    };
    return entities[character];
  });
}

function displayDate(timestamp: number): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp * 1000));
}

function numberValue(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits }).format(value);
}

function unitValue(value: number): string {
  return `${numberValue(value)}${selectedPlatform === "ios" ? "pt" : "dp"}`;
}

function imageSize(width: number | null, height: number | null): string {
  if (width == null || height == null) return "尺寸未知";
  return `${Math.round(width)} × ${Math.round(height)} px`;
}

function localImageSource(localPath: string | null): string | null {
  return localPath ? convertFileSrc(localPath) : null;
}

function androidFrame(design: CapturedDesign | undefined): PlatformFrame | null {
  if (!design) return null;
  if (design.coordinateSpace?.platform === "android") return design.coordinateSpace;
  if (design.width == null || design.height == null) return null;
  return {
    platform: "android",
    width: design.width * 2,
    height: design.height * 2,
    unit: "dp",
  };
}

function updatePlatformPicker(capture: CaptureResult | null) {
  const design = currentDesign(capture);
  showPlatformPicker(androidFrame(design || undefined), selectedPlatform);
}

function changeTargetPlatform(platform: TargetPlatform) {
  if (selectedPlatform === platform) return;
  selectedPlatform = platform;
  updatePlatformPicker(selectedCapture);
  renderLayerSelection();
}

function sliceDensity(slice: CapturedSlice): string {
  const pathParts = slice.outputDir.replace(/\\/g, "/").split("/").filter(Boolean);
  return pathParts[pathParts.length - 1] || "mipmap-xxhdpi";
}

function captureLayers(capture: CaptureResult): InspectableLayer[] {
  const design = currentDesign(capture);
  return capture.dataVersion && capture.dataVersion >= 5 ? design?.layers || [] : capture.layers || [];
}

function slicesForLayer(capture: CaptureResult, layer: InspectableLayer): CapturedSlice[] {
  const slices = captureSlices(capture);
  const exactMatches = slices.filter((slice) => slice.id === layer.id);
  if (exactMatches.length > 0 || !layer.hasSlice) return exactMatches;
  return slices.filter((slice) => slice.name === layer.name);
}

function sliceTotal(capture: CaptureResult): number {
  const design = currentDesign(capture);
  return capture.dataVersion && capture.dataVersion >= 5
    ? Math.max(design?.sliceTotalCount || 0, captureSlices(capture).length)
    : Math.max(capture.sliceTotalCount || 0, capture.slices.length);
}

function slicesComplete(capture: CaptureResult): boolean {
  const design = currentDesign(capture);
  return capture.dataVersion && capture.dataVersion >= 5
    ? design?.slicesComplete ?? true
    : capture.slicesComplete ?? true;
}

function captureSlices(capture: CaptureResult): CapturedSlice[] {
  const design = currentDesign(capture);
  return capture.dataVersion && capture.dataVersion >= 5 ? design?.slices || [] : capture.slices || [];
}

function currentCoordinate(): PlatformFrame | null {
  return androidFrame(currentDesign() || undefined);
}

function pageMenuId(capture: CaptureResult, designId: string): string {
  return `${capture.projectId}:${captureSourceKey(capture.sourceUrl)}:${designId}`;
}

function isSelectedPage(capture: CaptureResult, designId: string): boolean {
  return selectedPageMenuId === pageMenuId(capture, designId);
}

function currentDesign(capture: CaptureResult | null = selectedCapture): CapturedDesign | null {
  if (!capture) return null;
  const group = captureGroupDesigns(capture);
  const selected = selectedDesignId
    ? group.find(
    (item) => item.id === selectedDesignId
      && (!selectedDesignName || item.name === selectedDesignName)
      && item.error == null,
      ) || null
    : null;
  if (selectedDesignCaptureId && selected) {
    const sourceCapture = history.find((candidate) => candidate.captureId === selectedDesignCaptureId);
    const sourceDesign = sourceCapture?.designs.find((design) =>
      design.id === selected.id && design.name === selected.name && design.error == null,
    );
    if (sourceDesign?.localPath) return sourceDesign;
  }
  if (selected?.localPath) return selected;

  if (selected) {
    const persistedPage = history
      .flatMap((candidate) => candidate.designs.map((design) => ({ candidate, design })))
      .find(({ candidate, design }) =>
        candidate.captureId !== capture.captureId
        && design.id === selected.id
        && design.name === selected.name
        && design.localPath
        && design.error == null
        && (design.layers?.length || design.slices?.length),
      );
    if (persistedPage) return persistedPage.design;
  }

  return selected || group.find((item) => item.localPath && item.error == null) || null;
}

function savedPage(capture: CaptureResult, design: CapturedDesign) {
  return history.find((page) =>
    page.projectId === capture.projectId && page.designs.length === 1
    && page.designs[0].id === design.id && page.designs[0].localPath
    && !page.designs[0].error && isSinglePageSource(page.sourceUrl),
  );
}

function skippedSliceCount(slices: CapturedSlice[]): number {
  return slices.filter((slice) => slice.skipped).length;
}

function pageDownloadComplete(page: CaptureResult | undefined): boolean {
  return Boolean(page && page.designs[0]?.localPath && !page.designs[0].error
    && page.slicesComplete && !page.sliceFailedCount
    && page.sliceDownloadedCount + skippedSliceCount(page.slices) === page.sliceTotalCount
    && page.slices.length === page.sliceTotalCount
    && page.slices.every((slice) => !slice.error && (slice.localPath || slice.skipped)));
}

function captureForDesignData(capture: CaptureResult, design: CapturedDesign): CaptureResult {
  const page = savedPage(capture, design);
  if (page) return page;
  const hasCompleteDesign = capture.designs.some((item) =>
    item.id === design.id
    && item.name === design.name
    && item.localPath
    && item.error == null
    && (item.layers?.length || item.slices?.length),
  );
  if (hasCompleteDesign) return capture;
  return history.find((candidate) =>
    candidate.captureId !== capture.captureId
    && candidate.designs.some((item) =>
      item.id === design.id
      && item.name === design.name
      && item.localPath
      && item.error == null
      && (item.layers?.length || item.slices?.length),
    ),
  ) || capture;
}

function selectDesignPage(designId: string, designName?: string, skipDataFetch = false) {
  if (!selectedCapture) return;
  showingAllSlices = false;
  const matches = (item: CapturedDesign) => item.id === designId && (!designName || item.name === designName);
  const selectedDesign = selectedCapture.designs.find(matches);
  let pageDataMissing = false;
  if (
    designOverview.classList.contains("hidden")
    && selectedDesignId === designId
    && selectedDesignName === (designName || selectedDesign?.name)
    && selectedDesign?.localPath
    && !pageDataMissing
  ) {
    selectedPageMenuId = pageMenuId(selectedCapture, designId);
    renderHistory();
    renderPageList(selectedCapture);
  }
  let design = displayedHistoryDesigns(selectedCapture).find((item) => matches(item) && item.error == null);
  if (!design) return;
  const designDataCapture = captureForDesignData(selectedCapture, design);
  const persistedDesign = designDataCapture.designs.find((item) =>
    matches(item) && item.localPath && item.error == null,
  );
  if (persistedDesign) design = persistedDesign;
  pageDataMissing = selectedCapture.dataVersion && selectedCapture.dataVersion >= 5
    ? !design.layers?.length && !(isSinglePageSource(designDataCapture.sourceUrl) && pageDownloadComplete(designDataCapture))
    : false;
  // Keep navigation state visible while an uncached page is being fetched.
  selectedDesignId = designId;
  selectedDesignName = design.name;
  selectedDesignCaptureId = designDataCapture.captureId;
  selectedPageMenuId = pageMenuId(selectedCapture, design.id);
  overviewGroupId = null;
  designOverview.classList.add("hidden");

  if (!skipDataFetch && captureGroupDesigns(selectedCapture).length > 1 && pageDataMissing) {
    const sourceCapture = history.find((candidate) =>
      candidate.projectId === selectedCapture?.projectId
      && candidate.designs.some((item) => item.id === design.id && item.name === design.name),
    );
    const pageUrl = designPageUrl(sourceCapture?.sourceUrl || selectedCapture.sourceUrl, design.id);
    if (pageUrl) {
      pendingDesignSelection = { id: design.id, name: design.name };
      void startCapture(pageUrl, { force: true, recordHistory: false });
    }
    return;
  }
  if (!design.localPath) {
    // Metadata is already available: fetch only the missing bitmap.
    pendingDesignSelection = { id: design.id, name: design.name };
    startDesignDownload(designDataCapture, design);
    return;
  }
  selectedDesignId = design.id;
  selectedDesignName = design.name;
  selectedDesignCaptureId = captureForDesignData(selectedCapture, design).captureId;
  selectedPageMenuId = pageMenuId(selectedCapture, design.id);
  selectedLayerId = null;
  selectedCommentId = null;
  hoveredLayerId = null;
  hitStack = null;
  renderLayerMeasurements();
  commentPopover.classList.add("hidden");
  commentPopover.replaceChildren();
  renderPageList(selectedCapture);
  const source = localImageSource(design.localPath);
  canvasTitle.textContent = design.name;
  artboardImage.alt = design.name;
  artboardImage.src = source || "";
  restoreCanvasViewport(selectedCapture, design);
  renderResultMeta(selectedCapture);
  updatePlatformPicker(selectedCapture);
  showMcpLinkButton(designMcpTarget(selectedCapture, design));
  renderSliceOutlines(selectedCapture);
  renderCommentMarkers(selectedCapture);
  renderLayerSelection();
}

canvasBackButton.addEventListener("click", () => {
  if (!selectedCapture || !selectedDesignId || !activeViewportKey) return;
  const page = selectedCapture.designs.find((design) => design.id === selectedDesignId);
  if (!page || activeViewportKey !== pageViewportKey(selectedCapture, page)) return;
  overviewGroupId = page.groupId || "";
  renderDesignOverview(selectedCapture, true);
  canvasTitle.textContent = selectedCapture.projectName;
  showMcpLinkButton(null);
});

function designPageUrl(sourceUrl: string, designId: string): string | null {
  try {
    const url = new URL(sourceUrl);
    const hashQueryIndex = url.hash.indexOf("?");
    const params = new URLSearchParams(hashQueryIndex >= 0 ? url.hash.slice(hashQueryIndex + 1) : url.search);
    params.set("image_id", designId);
    params.delete("child");
    params.set("designbridge_single_page", "1");
    if (hashQueryIndex >= 0) {
      url.hash = `${url.hash.slice(0, hashQueryIndex + 1)}${params.toString()}`;
    } else {
      url.search = params.toString();
    }
    return url.toString();
  } catch {
    return null;
  }
}

function designComments(design: CapturedDesign | null): DesignComment[] {
  return design?.comments || [];
}

function applyCanvasZoom() {
  for (const button of zoomPresetButtons) {
    button.setAttribute("aria-pressed", String(Number(button.value) === activeZoom()));
  }
  if (!designOverview.classList.contains("hidden")) {
    designOverview.style.setProperty("--preview-width", `${190 * overviewZoom / 100}px`);
    zoomInput.value = numberValue(overviewZoom);
    zoomOutButton.disabled = overviewZoom <= MIN_CANVAS_ZOOM;
    zoomInButton.disabled = overviewZoom >= MAX_CANVAS_ZOOM;
    return;
  }
  const coordinate = currentCoordinate();
  if (!coordinate) return;
  const scale = canvasZoom / 100;
  const width = coordinate.width * scale;
  const height = coordinate.height * scale;
  artboardWrap.style.width = `${width}px`;
  artboardWrap.style.aspectRatio = `${coordinate.width} / ${coordinate.height}`;
  artboardScroll.style.setProperty("--canvas-artboard-width", `${width}px`);
  artboardScroll.style.setProperty("--canvas-artboard-height", `${height}px`);
  zoomInput.value = numberValue(activeZoom());
  zoomOutButton.disabled = canvasZoom <= MIN_CANVAS_ZOOM;
  zoomInButton.disabled = canvasZoom >= MAX_CANVAS_ZOOM;
  window.requestAnimationFrame(positionCommentPopover);
}

function applyCanvasPan() {
  artboardWrap.style.setProperty("--canvas-pan-x", `${canvasPanX}px`);
  artboardWrap.style.setProperty("--canvas-pan-y", `${canvasPanY}px`);
  artboardScroll.style.setProperty("--canvas-pan-x", `${canvasPanX}px`);
  artboardScroll.style.setProperty("--canvas-pan-y", `${canvasPanY}px`);
  window.requestAnimationFrame(positionCommentPopover);
}

function centerCanvas() {
  const containerBounds = artboardScroll.getBoundingClientRect();
  const canvasBounds = artboardWrap.getBoundingClientRect();
  canvasPanX = (containerBounds.width - canvasBounds.width) / 2;
  canvasPanY = (containerBounds.height - canvasBounds.height) / 2;
  canvasPositionInitialized = true;
  applyCanvasPan();
  persistCanvasViewport();
}

function setCanvasZoom(nextZoom: number, anchor?: { x: number; y: number }) {
  const next = Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, nextZoom));
  if (!Number.isFinite(next)) return;
  if (!designOverview.classList.contains("hidden")) {
    const bounds = designOverview.getBoundingClientRect();
    const x = anchor?.x ?? bounds.left + bounds.width / 2;
    const y = anchor?.y ?? bounds.top + bounds.height / 2;
    const item = document.elementFromPoint(x, y)?.closest<HTMLElement>(".design-overview-item");
    const before = item?.getBoundingClientRect();
    overviewZoom = Math.round(next * 10) / 10;
    applyCanvasZoom();
    if (item && before && before.height) {
      const after = item.getBoundingClientRect();
      designOverview.scrollTop += after.top + (y - before.top) * after.height / before.height - y;
    }
    return;
  }
  const oldBounds = artboardWrap.getBoundingClientRect();
  const anchorPoint = anchor || {
    x: artboardScroll.getBoundingClientRect().left + artboardScroll.clientWidth / 2,
    y: artboardScroll.getBoundingClientRect().top + artboardScroll.clientHeight / 2,
  };
  const relativeX = oldBounds.width > 0 ? (anchorPoint.x - oldBounds.left) / oldBounds.width : 0.5;
  const relativeY = oldBounds.height > 0 ? (anchorPoint.y - oldBounds.top) / oldBounds.height : 0.5;

  canvasZoom = Math.round(next * 10) / 10;
  hitStack = null;
  applyCanvasZoom();

  if (oldBounds.width > 0 && oldBounds.height > 0) {
    const newBounds = artboardWrap.getBoundingClientRect();
    const newAnchorX = newBounds.left + relativeX * newBounds.width;
    const newAnchorY = newBounds.top + relativeY * newBounds.height;
    canvasPanX += anchorPoint.x - newAnchorX;
    canvasPanY += anchorPoint.y - newAnchorY;
    applyCanvasPan();
  }
  persistCanvasViewport();
}

function activeZoom() {
  return designOverview.classList.contains("hidden") ? canvasZoom : overviewZoom;
}

function safeCssColor(value: string | null): string {
  if (!value) return "transparent";
  const valid = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%]+\))$/i.test(value.trim());
  return valid ? value : "transparent";
}

function colorLabel(value: string | null): string {
  if (!value) return "无颜色值";
  const match = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (!match) return value;
  const hex = match
    .slice(1, 4)
    .map((item) => Math.max(0, Math.min(255, Math.round(Number(item)))).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `#${hex}`;
}

function previewItems(capture: CaptureResult): PreviewItem[] {
  return captureSlices(capture).flatMap((slice, index) => {
      const src = localImageSource(slice.localPath);
      return !src || slice.error
        ? []
        : [{
            key: `slice-${index}`,
            src,
            title: slice.name,
            detail: `尺寸 ${imageSize(slice.width, slice.height)} · 格式 ${slice.outputFormat.toUpperCase()} · 目录 ${sliceDensity(slice)}`,
          }];
    });
}

function showPreview(key: string) {
  if (!selectedCapture) return;
  const items = previewItems(selectedCapture);
  const index = items.findIndex((item) => item.key === key);
  if (index >= 0) showPhotoPreview({ items, index });
}

type GroupDownloadStatus = {
  key: string;
  captureId: string;
  groupId: string;
  firstError: string;
  skipped: number;
};

let statusDownload: GroupDownloadStatus | null = null;

function setStatus(label: string, tone: "idle" | "working" | "success" | "error" = "idle", download: GroupDownloadStatus | null = null) {
  statusDownload = download;
  appStatus.className = `app-status ${tone}`;
  const statusLabel = appStatus.querySelector<HTMLElement>("span:last-child")!;
  statusLabel.textContent = label;
  appStatus.title = label;
  statusLogs.push({ time: Date.now(), label, tone });
  if (statusLogs.length > 200) statusLogs.splice(0, statusLogs.length - 200);
  renderStatusLogs();
}

function renderStatusLogs() {
  statusLogList.innerHTML = statusLogs.map((entry) => `
    <div class="status-log-entry is-${escapeHtml(entry.tone)}">
      <time>${new Date(entry.time).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time>
      <span>${escapeHtml(entry.label)}</span>
    </div>
  `).join("");
  statusLogList.scrollTop = statusLogList.scrollHeight;
}

function toggleStatusLogPanel() {
  const expanded = !statusLogPanel.classList.contains("hidden");
  statusLogPanel.classList.toggle("hidden", expanded);
  appStatus.setAttribute("aria-expanded", String(!expanded));
  progressPanel.setAttribute("aria-expanded", String(!expanded));
}

appStatus.addEventListener("click", toggleStatusLogPanel);
progressPanel.addEventListener("click", toggleStatusLogPanel);
progressPanel.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  toggleStatusLogPanel();
});

document.addEventListener("pointerdown", (event) => {
  const target = event.target as Node;
  if (
    statusLogPanel.classList.contains("hidden")
    || statusLogPanel.contains(target)
    || appStatus.contains(target)
    || progressPanel.contains(target)
  ) return;
  statusLogPanel.classList.add("hidden");
  appStatus.setAttribute("aria-expanded", "false");
  progressPanel.setAttribute("aria-expanded", "false");
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || statusLogPanel.classList.contains("hidden")) return;
  statusLogPanel.classList.add("hidden");
  appStatus.setAttribute("aria-expanded", "false");
  progressPanel.setAttribute("aria-expanded", "false");
});

clearStatusLogButton.addEventListener("click", (event) => {
  event.stopPropagation();
  statusLogs.length = 0;
  renderStatusLogs();
});

function renderCodexMcpStatus(available: boolean) {
  installPluginButton.disabled = available;
  installPluginButton.textContent = available ? "MCP 服务可用" : "安装 Codex 插件";
  installPluginButton.classList.toggle("is-ready", available);
  installPluginButton.title = available
    ? "DesignBridge MCP 已注册并可由 Codex 启动"
    : "安装 DesignBridge Codex 插件和 MCP 服务";
}

async function refreshCodexMcpStatus() {
  try {
    renderCodexMcpStatus(await invoke<boolean>("codex_mcp_status"));
  } catch (error) {
    console.warn("Codex MCP 状态检测失败", error);
    renderCodexMcpStatus(false);
  }
}

async function installCodexPlugin() {
  installPluginButton.disabled = true;
  installPluginButton.textContent = "正在安装…";
  setStatus("正在安装 Codex 插件", "working");
  clearError();

  try {
    await invoke<string>("install_codex_plugin");
    await refreshCodexMcpStatus();
    setStatus("安装完成，请完全退出并重新打开 Codex，然后新建任务", "success");
  } catch (error) {
    installPluginButton.textContent = "安装失败，重试";
    setStatus("插件安装失败", "error");
    showError(String(error));
  } finally {
    if (!installPluginButton.classList.contains("is-ready")) {
      installPluginButton.disabled = false;
    }
  }
}

let codexSkillPath: string | null = null;

async function openCodexSkill(target: "file" | "folder") {
  if (!codexSkillPath) return;
  try {
    await invoke("open_codex_skill", { target });
    skillDialog.close();
  } catch (error) {
    skillDialogError.textContent = `无法打开 Skill 文件：${String(error)}`;
    skillDialogError.classList.remove("hidden");
  }
}

async function showSkillDialog() {
  skillDialogError.classList.add("hidden");
  skillDialogPath.textContent = "正在查找 Skill 文件…";
  skillDialog.showModal();
  const projectPath = await invoke<string>("current_project_path");
  skillProjectPath = projectPath;
  skillProjectCurrent.textContent = `当前项目：${projectPath}`;
  await loadProjectSkills();
  try {
    codexSkillPath = await invoke<string>("codex_skill_path");
    skillDialogPath.textContent = codexSkillPath;
  } catch (error) {
    codexSkillPath = null;
    skillDialogPath.textContent = "尚未安装 Codex 插件，请先点击“安装 Codex 插件”。";
    skillDialogError.textContent = String(error);
    skillDialogError.classList.remove("hidden");
  }
}

type ProjectSkill = { name: string; path: string; enabled: boolean };
let skillProjectPath = "";
let pendingSkillDelete: string | null = null;
async function loadProjectSkills() {
  const projectPath = skillProjectPath;
  if (!projectPath) { skillDialogError.textContent = "请先填写开发项目目录。"; skillDialogError.classList.remove("hidden"); return; }
  try {
    const skills = await invoke<ProjectSkill[]>("list_project_skills", { projectPath });
    skillList.innerHTML = skills.length ? skills.map(skill => `<div class="skill-list-row" data-skill-name="${escapeHtml(skill.name)}"><span class="skill-list-name">${escapeHtml(skill.name)}</span><label class="skill-list-toggle"><input type="checkbox" ${skill.enabled ? "checked" : ""} data-skill-toggle> 启用</label><button type="button" class="secondary-button" data-skill-edit>编辑</button><button type="button" class="danger-button" data-skill-delete>删除</button></div>`).join("") : '<div class="skill-list-empty">还没有自定义 Skill</div>';
    skillList.querySelectorAll<HTMLElement>(".skill-list-row").forEach(row => {
      const name = row.dataset.skillName!;
      row.querySelector<HTMLInputElement>("[data-skill-toggle]")?.addEventListener("change", async event => { await invoke("set_project_skill_enabled", { projectPath, skillName: name, enabled: (event.target as HTMLInputElement).checked }); });
      row.querySelector("[data-skill-edit]")?.addEventListener("click", () => { const skill = skills.find(item => item.name === name); if (skill) void openSkillEditor(skill.path); });
      row.querySelector("[data-skill-delete]")?.addEventListener("click", () => { pendingSkillDelete = name; skillDeleteMessage.textContent = `确定删除 Skill「${name}」吗？删除后无法恢复。`; skillDeleteDialog.showModal(); });
    });
  } catch (error) { skillDialogError.textContent = String(error); skillDialogError.classList.remove("hidden"); }
}

async function openSkillEditor(path: string) {
  editingSkillPath = path;
  skillEditorError.classList.add("hidden");
  try {
    skillEditorInput.value = await invoke<string>("read_skill_file", { path });
    if (skillDialog.open) skillDialog.close();
    skillEditorDialog.showModal();
    skillEditorInput.focus();
  } catch (error) { skillEditorError.textContent = String(error); skillEditorError.classList.remove("hidden"); }
}

skillEditorSave.addEventListener("click", async () => {
  if (!editingSkillPath) return;
  skillEditorSave.disabled = true;
  try { await invoke("write_skill_file", { path: editingSkillPath, content: skillEditorInput.value }); skillEditorDialog.close(); }
  catch (error) { skillEditorError.textContent = String(error); skillEditorError.classList.remove("hidden"); }
  finally { skillEditorSave.disabled = false; }
});
skillEditorLocal.addEventListener("click", async () => { if (editingSkillPath) await invoke("open_local_path", { path: editingSkillPath }); });
skillEditorClose.addEventListener("click", () => skillEditorDialog.close());
skillEditorCancel.addEventListener("click", () => skillEditorDialog.close());
skillEditorFullscreen.addEventListener("click", async () => {
  skillEditorDialog.classList.toggle("is-maximized");
  const maximized = skillEditorDialog.classList.contains("is-maximized");
  skillEditorFullscreen.innerHTML = iconMarkup(maximized ? Minimize2 : Maximize2, "skill-editor-fullscreen-icon");
  skillEditorFullscreen.setAttribute("aria-label", maximized ? "退出全屏编辑" : "全屏编辑");
});

async function addSkillToProject() {
  const projectPath = skillProjectPath;
  const skillName = customSkillNameInput.value.trim();
  if (!projectPath) {
    customSkillError.textContent = "当前项目目录不可用。";
    customSkillError.classList.remove("hidden");
    return;
  }
  if (!/^[A-Za-z0-9_-]+$/.test(skillName)) {
    customSkillError.textContent = "请输入有效的 Skill 名称，只能使用字母、数字、短横线和下划线。";
    customSkillError.classList.remove("hidden");
    customSkillNameInput.focus();
    return;
  }
  addSkillButton.disabled = true;
  try {
    const path = await invoke<string>("create_custom_skill", {
      projectPath,
      skillName,
    });
    codexSkillPath = path;
    await invoke("open_local_path", { path });
    await loadProjectSkills();
    customSkillDialog.close();
    skillDialog.close();
    setStatus("自定义 Skill 已创建，正在用本地编辑器打开", "success");
  } catch (error) {
    customSkillError.textContent = String(error);
    customSkillError.classList.remove("hidden");
  } finally {
    addSkillButton.disabled = false;
  }
}

configureSkillButton.addEventListener("click", () => void showSkillDialog());
openSkillFolderButton.addEventListener("click", () => void openCodexSkill("folder"));
addSkillButton.addEventListener("click", () => void addSkillToProject());
addCustomSkillButton.addEventListener("click", () => { customSkillError.classList.add("hidden"); customSkillNameInput.value = ""; customSkillDialog.showModal(); customSkillNameInput.focus(); });
customSkillCancelButton.addEventListener("click", () => customSkillDialog.close());
skillDeleteCancel.addEventListener("click", () => { pendingSkillDelete = null; skillDeleteDialog.close(); });
skillDeleteConfirm.addEventListener("click", async () => { if (!pendingSkillDelete) return; const name = pendingSkillDelete; skillDeleteConfirm.disabled = true; try { await invoke("delete_project_skill", { projectPath: skillProjectPath, skillName: name }); skillDeleteDialog.close(); await loadProjectSkills(); } finally { pendingSkillDelete = null; skillDeleteConfirm.disabled = false; } });
skillDialogClose.addEventListener("click", () => skillDialog.close());

async function openInstalledBrowserExtension() {
  if (!installedBrowserExtensionPath) return;
  try {
    await openPath(installedBrowserExtensionPath);
  } catch (error) {
    setStatus("无法自动打开扩展目录", "error");
    showError(`扩展已经安装，但无法打开目录：${String(error)}`);
  }
}

async function copyBrowserExtensionPath() {
  if (!installedBrowserExtensionPath) return;
  try {
    await navigator.clipboard.writeText(installedBrowserExtensionPath);
    copyBrowserExtensionPathButton.textContent = "已复制目录";
    window.setTimeout(() => {
      copyBrowserExtensionPathButton.textContent = "复制扩展目录";
    }, 1600);
  } catch (error) {
    showError(`无法复制扩展目录：${String(error)}`);
  }
}

async function openBrowserExtensionManager() {
  openBrowserExtensionManagerButton.disabled = true;
  openBrowserExtensionManagerButton.textContent = "正在打开…";
  browserExtensionError.textContent = "";
  browserExtensionError.classList.add("hidden");
  try {
    await invoke("open_browser_extension_manager", { browser: browserExtensionBrowser.value });
    openBrowserExtensionManagerButton.textContent = "扩展管理页已打开";
    setStatus("请在浏览器中点击“加载已解压的扩展程序”", "working");
  } catch (error) {
    openBrowserExtensionManagerButton.textContent = "重新打开";
    browserExtensionError.textContent = String(error);
    browserExtensionError.classList.remove("hidden");
  } finally {
    openBrowserExtensionManagerButton.disabled = false;
  }
}

async function installBrowserExtension() {
  installBrowserExtensionButton.disabled = true;
  installBrowserExtensionButton.textContent = "正在准备…";
  setStatus("正在准备浏览器扩展", "working");
  clearError();

  try {
    const result = await invoke<BrowserExtensionInstallResult>("install_browser_extension");
    installedBrowserExtensionPath = result.extensionPath;
    browserExtensionPath.textContent = result.extensionPath;
    browserExtensionBrowsers.textContent = result.configuredBrowsers.length
      ? result.configuredBrowsers.join("、")
      : "Chrome / Edge / Chromium";
    browserExtensionError.textContent = "";
    browserExtensionError.classList.add("hidden");
    openBrowserExtensionManagerButton.textContent = "打开扩展管理页";
    browserExtensionDialog.showModal();
    browserExtensionDialog.focus({ preventScroll: true });
    installBrowserExtensionButton.textContent = "浏览器扩展已准备";
    setStatus("请在浏览器中确认加载扩展", "working");
  } catch (error) {
    installBrowserExtensionButton.textContent = "安装失败，重试";
    setStatus("浏览器扩展安装失败", "error");
    showError(String(error));
  } finally {
    installBrowserExtensionButton.disabled = false;
  }
}

function browserExtensionReady(status: BrowserExtensionStatus): boolean {
  return status.installed
    && status.enabled
    && status.autoCaptureReady
    && status.nativeHostInstalled
    && status.connected
    && status.versionCurrent;
}

function renderBrowserExtensionStatus(status: BrowserExtensionStatus | null) {
  const methodButton = captureMethodButtons.find((button) => button.dataset.captureMethod === "browser");
  const ready = status ? browserExtensionReady(status) : false;
  methodButton?.classList.toggle("is-available", ready);
  methodButton?.classList.toggle("is-unavailable", Boolean(status) && !ready);
  browserConnectionState.classList.toggle("is-checking", !status);
  browserConnectionState.classList.toggle("is-connected", ready);
  browserConnectionState.classList.toggle("is-disconnected", Boolean(status) && !ready);
  browserConnectionState.textContent = !status ? "检测中" : ready ? "已连接" : "未连接";

  if (!methodButton) return;
  methodButton.title = !status
    ? "正在检测浏览器扩展连接"
    : ready
      ? `${status.browser}：扩展 ${status.extensionVersion} 已连接当前客户端`
      : status.connected && !status.versionCurrent
        ? `${status.browser}：扩展版本 ${status.extensionVersion || "未知"}，需要更新并重新加载`
        : status.installed
          ? `${status.browser}：扩展未连接当前客户端`
          : `${status.browser}：未检测到 DesignBridge 扩展`;
}

function browserExtensionUnavailableMessage(status: BrowserExtensionStatus): string {
  if (status.connected && !status.versionCurrent) {
    return `${status.browser} 中仍是旧版 DesignBridge 扩展（${status.extensionVersion || "版本未知"}），请重新安装并在扩展管理页点击“重新加载”`;
  }
  if (!status.nativeHostInstalled) {
    return "浏览器通信程序尚未安装，请重新点击“安装浏览器扩展”";
  }
  if (status.installed && !status.enabled) {
    return `${status.browser} 中的 DesignBridge 扩展未启用，请先在扩展管理页启用`;
  }
  if (status.installed && status.enabled && !status.autoCaptureReady) {
    return `${status.browser} 中仍是旧版 DesignBridge 扩展，请在扩展管理页点击“重新加载”`;
  }
  if (status.installed) {
    return `${status.browser} 中的 DesignBridge 扩展未连接当前客户端，请确认浏览器正在运行并重新加载扩展`;
  }
  return `未检测到 ${status.browser} 中的 DesignBridge 扩展，请先点击“安装浏览器扩展”`;
}

async function refreshBrowserExtensionStatus(announce = false): Promise<BrowserExtensionStatus> {
  const status = await invoke<BrowserExtensionStatus>("browser_extension_status", {
    browser: browserExtensionBrowser.value,
  });
  const ready = browserExtensionReady(status);
  renderBrowserExtensionStatus(status);
  if (["浏览器扩展已准备", "安装失败，重试"].includes(installBrowserExtensionButton.textContent || "")) {
    installBrowserExtensionButton.textContent = "安装浏览器扩展";
  }

  if (announce) {
    const label = ready ? `${status.browser} 扩展已连接` : "浏览器扩展未连接";
    setStatus(label, ready ? "success" : "error");
  }
  return status;
}

function reportBrowserExtensionStatus() {
  renderBrowserExtensionStatus(null);
  void refreshBrowserExtensionStatus(true).catch((error) => {
    renderBrowserExtensionStatus({
      browser: browserExtensionBrowser.selectedOptions[0]?.textContent || "当前浏览器",
      installed: false,
      enabled: false,
      autoCaptureReady: false,
      nativeHostInstalled: false,
      connected: false,
      versionCurrent: false,
      extensionVersion: null,
    });
    setStatus("无法检测浏览器插件", "error");
    showError(String(error));
  });
}

function showError(message: string) {
  fieldError.textContent = message;
  fieldError.classList.remove("hidden");
  showPermissionDialog(message);
}

function clearError() {
  fieldError.textContent = "";
  fieldError.classList.add("hidden");
}

function setProgress(progress: CaptureProgress) {
  const percent = Math.max(0, Math.min(100, progress.percent));
  progressPanel.classList.remove("hidden");
  progressMessage.textContent = progress.message;
  progressValue.textContent = `${percent}%`;
  progressBar.style.width = `${percent}%`;
  statusLogs.push({ time: Date.now(), label: `${progress.message}（${percent}%）`, tone: "working" });
  if (statusLogs.length > 200) statusLogs.splice(0, statusLogs.length - 200);
  renderStatusLogs();
}

function updateAttemptProgress(progress: CaptureProgress) {
  const attempt = captureAttempts.find(
    (item) => item.captureId === progress.captureId || item.key === activeCaptureKey,
  );
  if (!attempt) return null;
  if (!attempt.captureId && progress.captureId) attempt.captureId = progress.captureId;
  attempt.status = "capturing";
  attempt.message = progress.message;
  attempt.percent = Math.max(0, Math.min(100, progress.percent));
  persistCaptureAttempts();
  renderHistory();
  return attempt;
}

function markAttemptFailed(key: string, message: string) {
  const attempt = captureAttempts.find((item) => item.key === key);
  if (!attempt) return;
  attempt.status = "failed";
  attempt.message = message;
  persistCaptureAttempts();
  if (selectedHistoryKey === key) renderCaptureAttempt(attempt);
  else renderHistory();
}

function failCaptureAttempt(key: string, message: string) {
  const retainedCapture = history.find((capture) => captureSourceKey(capture.sourceUrl) === key);
  const wasReplacing = replacementCaptureIds.delete(key);
  if (!wasReplacing || !retainedCapture) {
    markAttemptFailed(key, message);
    return;
  }

  captureAttempts = captureAttempts.filter((attempt) => attempt.key !== key);
  persistCaptureAttempts();
  if (selectedHistoryKey === key) renderCapture(retainedCapture);
  else renderHistory();
}

function setCapturing(capturing: boolean) {
  captureButton.disabled = capturing || !urlInput.value.trim();
  captureButton.textContent = capturing ? "抓取中…" : "开始抓取";
  cancelButton.classList.toggle("hidden", !capturing);
  urlInput.disabled = capturing;
  captureMethodButtons.forEach((button) => {
    button.disabled = capturing;
  });
  clearCacheButton.disabled = capturing;
  showMcpRefreshState(capturing && activeCaptureKey === activeCurrentPageRefreshKey);
  if (!capturing) {
    activeCaptureId = null;
    activeCaptureKey = null;
    activeCurrentPageRefreshKey = null;
  }
}

function updateCaptureButtonState() {
  captureButton.disabled = urlInput.disabled || !urlInput.value.trim();
}

updateCaptureButtonState();

function beginBrowserCapture(request: BrowserCaptureRequested) {
  clearError();
  setCaptureMethod("browser");
  const key = captureSourceKey(request.sourceUrl);
  const existingCapture = history.find((capture) => captureSourceKey(capture.sourceUrl) === key);
  if (existingCapture && !isSinglePageSource(request.sourceUrl)) replacementCaptureIds.set(key, existingCapture.captureId);

  let attempt = captureAttempts.find((item) => item.key === key);
  if (!attempt) {
    attempt = {
      key,
      sourceUrl: request.sourceUrl,
      captureId: request.captureId,
      status: "capturing",
      message: "已从浏览器接收设计稿，Rust 正在读取数据…",
      percent: 18,
      updatedAt: Date.now(),
    };
    captureAttempts.push(attempt);
  } else {
    attempt.sourceUrl = request.sourceUrl;
    attempt.captureId = request.captureId;
    attempt.status = "capturing";
    attempt.message = "已从浏览器接收设计稿，Rust 正在读取数据…";
    attempt.percent = 18;
    attempt.updatedAt = Date.now();
  }

  persistCaptureAttempts();
  activeCaptureId = request.captureId;
  activeCaptureKey = key;
  urlInput.value = request.sourceUrl;
  if (existingCapture) renderCapture(existingCapture);
  else renderCaptureAttempt(attempt);
  scrollHistoryEntryIntoView(key);
  setCapturing(true);
  setStatus("浏览器扩展抓取中", "working");
  setProgress({
    captureId: request.captureId,
    stage: "authorize",
    message: attempt.message,
    percent: attempt.percent,
  });
}

function dedupeHistory(captures: CaptureResult[]): CaptureResult[] {
  const sorted = [...captures].sort((a, b) => b.capturedAt - a.capturedAt);
  const seen = new Set<string>();
  return sorted.filter((capture) => {
    const key = captureSourceKey(capture.sourceUrl);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function historyEntries(): HistoryEntry[] {
  const multiPageCaptures = history.filter((capture) => captureGroupDesigns(capture).length > 1);
  const groupedDesignIds = new Set(multiPageCaptures.flatMap((capture) => captureGroupDesigns(capture).map((design) => design.id)));
  const visibleHistory = history.filter((capture) => {
    if (captureGroupDesigns(capture).length > 1) return true;
    return !captureGroupDesigns(capture).some((design) => groupedDesignIds.has(design.id));
  });
  const captures = visibleHistory.map((capture): HistoryEntry => ({
    key: captureSourceKey(capture.sourceUrl),
    updatedAt: capture.capturedAt * 1000,
    capture,
  }));
  const successfulKeys = new Set(captures.map((entry) => entry.key));
  const attempts = captureAttempts
    .filter((attempt) => !successfulKeys.has(attempt.key) && !groupedDesignIds.has(sourceImageId(attempt.sourceUrl) || ""))
    .map((attempt): HistoryEntry => ({ key: attempt.key, updatedAt: attempt.updatedAt, attempt }));
  return [...captures, ...attempts].sort((a, b) => b.updatedAt - a.updatedAt);
}

function sourceImageId(sourceUrl: string): string | null {
  try {
    const url = new URL(sourceUrl);
    const hashQueryIndex = url.hash.indexOf("?");
    const params = new URLSearchParams(hashQueryIndex >= 0 ? url.hash.slice(hashQueryIndex + 1) : url.search);
    return params.get("image_id");
  } catch {
    return null;
  }
}

function captureGroupDesigns(capture: CaptureResult): CapturedDesign[] {
  hydrateDesignGroups(capture);
  return capture.designs.filter((item) => item.error == null);
}

function hydrateDesignGroups(capture: CaptureResult) {
  const sectors = (capture.rawMetadata || []).flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const data = (raw as { data?: unknown }).data;
    if (!data || typeof data !== "object") return [];
    const value = (data as { sectors?: unknown }).sectors;
    return Array.isArray(value) ? value : [];
  });
  const sectorImageIds = new Set<string>();
  for (const sector of sectors) {
    if (!sector || typeof sector !== "object") continue;
    const item = sector as { id?: unknown; images?: unknown };
    if (typeof item.id !== "string" || !Array.isArray(item.images)) continue;
    for (const imageId of item.images) {
      if (typeof imageId !== "string") continue;
      sectorImageIds.add(imageId);
      const design = capture.designs.find((candidate) => candidate.id === imageId);
      if (design) design.groupId = item.id;
    }
  }
  if (sectors.length) {
    for (const design of capture.designs) {
      if (!sectorImageIds.has(design.id)) design.groupId = null;
    }
    return;
  }
  if (capture.designs.some((design) => design.groupId)) return;
  const images = (capture.rawMetadata || []).flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const data = (raw as { data?: unknown }).data;
    if (!data || typeof data !== "object") return [];
    const images = (data as { images?: unknown }).images;
    return Array.isArray(images) ? images : [];
  });
  const groupRoots = new Map<string, string>();
  for (const image of images) {
    if (!image || typeof image !== "object") continue;
    const item = image as { id?: unknown; group?: unknown };
    const rootId = typeof item.id === "string" ? item.id : null;
    const children = Array.isArray(item.group) ? item.group : [];
    if (!rootId || children.length === 0) continue;
    groupRoots.set(rootId, rootId);
    for (const child of children) {
      if (typeof child === "string") groupRoots.set(child, rootId);
    }
  }
  if (groupRoots.size === 0) return;
  for (const design of capture.designs) {
    const groupId = groupRoots.get(design.id);
    if (groupId) design.groupId = groupId;
  }
}

function lanhuSectors(capture: CaptureResult): Array<{ id: string; name: string; count: number }> {
  const imageGroups = new Map<string, number>();
  return (capture.rawMetadata || []).flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const data = (raw as { data?: unknown }).data;
    if (!data || typeof data !== "object") return [];
    const images = (data as { images?: unknown }).images;
    if (Array.isArray(images)) for (const image of images) {
      if (!image || typeof image !== "object") continue;
      const item = image as { id?: unknown; group?: unknown };
      if (typeof item.id === "string") imageGroups.set(item.id, 1 + (Array.isArray(item.group) ? item.group.length : 0));
    }
    const sectors = (data as { sectors?: unknown }).sectors;
    if (!Array.isArray(sectors)) return [];
    return sectors.flatMap((sector) => {
      if (!sector || typeof sector !== "object") return [];
      const item = sector as { id?: unknown; name?: unknown; images?: unknown };
      return typeof item.id === "string" && typeof item.name === "string"
        ? [{ id: item.id, name: item.name, count: imageGroups.get(item.id) || (Array.isArray(item.images) ? item.images.length : 0) }]
        : [];
    });
  });
}

function findParentCaptureForPage(capture: CaptureResult): CaptureResult | null {
  if (!isSinglePageSource(capture.sourceUrl)) return null;
  const incoming = capture.designs[0];
  if (!incoming) return null;
  const isParentCapture = (candidate: CaptureResult) =>
    candidate.captureId !== capture.captureId
    && !isSinglePageSource(candidate.sourceUrl)
    && candidate.projectId === capture.projectId
    && candidate.designs.some((design) =>
      design.id === incoming.id && design.name === incoming.name && design.error == null,
    );
  if (selectedCapture && isParentCapture(selectedCapture)) return selectedCapture;
  const matching = history.find(isParentCapture);
  if (matching) return matching;
  const candidates = history.filter((candidate) =>
    candidate.captureId !== capture.captureId
    && !isSinglePageSource(candidate.sourceUrl)
    && candidate.projectId === capture.projectId,
  );
  return candidates.find((candidate) => candidate.designs.length > 1) || candidates[0] || null;
}

function designPageKey(sourceUrl: string, designId: string): string | null {
  const pageUrl = designPageUrl(sourceUrl, designId);
  return pageUrl ? captureSourceKey(pageUrl) : null;
}

function prunePagesRemovedByListRefresh(
  previousCapture: CaptureResult | null,
  refreshedCapture: CaptureResult,
): string[] {
  if (!previousCapture || isSinglePageSource(refreshedCapture.sourceUrl)) return [];
  const refreshedDesigns = new Set(
    refreshedCapture.designs
      .map((design) => designPageKey(refreshedCapture.sourceUrl, design.id))
      .filter((key): key is string => Boolean(key)),
  );
  const removedDesigns = new Set(
    previousCapture.designs
      .map((design) => ({
        design,
        key: designPageKey(previousCapture.sourceUrl, design.id),
      }))
      .filter((item): item is { design: CapturedDesign; key: string } =>
        item.key !== null && !refreshedDesigns.has(item.key),
      ),
  );
  if (!removedDesigns.size) return [];

  const staleCaptureIds = history
    .filter((capture) =>
      capture.projectId === refreshedCapture.projectId
      && isSinglePageSource(capture.sourceUrl)
      && capture.designs.length > 0
      && capture.designs.every((design) => {
        const key = designPageKey(capture.sourceUrl, design.id);
        return Boolean(key) && [...removedDesigns].some((item) => item.key === key);
      }),
    )
    .map((capture) => capture.captureId);
  const staleCaptureIdSet = new Set(staleCaptureIds);
  history = history.filter((capture) => !staleCaptureIdSet.has(capture.captureId));

  const retainedCollectionDesignIds = new Set(
    history
      .filter((capture) => capture.projectId === refreshedCapture.projectId && !isSinglePageSource(capture.sourceUrl))
      .flatMap((capture) => capture.designs.map((design) => design.id)),
  );
  let favoritesChanged = false;
  for (const { design } of removedDesigns) {
    const designId = design.id;
    if (retainedCollectionDesignIds.has(designId)) continue;
    favoritesChanged = favoriteDesignKeys.delete(`${refreshedCapture.projectId}:${designId}`) || favoritesChanged;
  }
  if (favoritesChanged) persistFavoriteDesigns();
  return staleCaptureIds;
}

function historyCaptureTitle(capture: CaptureResult): string {
  return capture.projectName;
}

function attemptName(attempt: CaptureAttempt): string {
  try {
    const url = new URL(attempt.sourceUrl);
    const hashQueryIndex = url.hash.indexOf("?");
    const params = new URLSearchParams(hashQueryIndex >= 0 ? url.hash.slice(hashQueryIndex + 1) : url.search);
    const imageId = params.get("image_id");
    return imageId ? `设计稿 ${imageId.slice(0, 8)}` : "蓝湖设计稿";
  } catch {
    return "蓝湖设计稿";
  }
}

function designThumbnailSource(design: CapturedDesign): string | null {
  const localPath = design.localPath || history
    .flatMap((capture) => capture.designs)
    .find((item) => item.id === design.id && item.localPath && item.error == null)?.localPath || null;
  return localImageSource(localPath);
}

function pageThumbnailMarkup(design: CapturedDesign | undefined): string {
  if (!design) return iconMarkup(Folder, "history-folder-icon");
  const source = designThumbnailSource(design);
  return source
    ? `<span class="history-page-thumbnail"><img src="${escapeHtml(source)}" alt="" /></span>`
    : iconMarkup(ImageIcon, "history-page-icon");
}

function renderHistory() {
  const entries = historyEntries();
  historyCount.textContent = String(entries.reduce((count, entry) =>
    count + (entry.capture ? displayedHistoryDesigns(entry.capture).length : 1), 0));
  if (entries.length === 0) {
    historyList.innerHTML = '<p class="history-empty">暂无记录</p>';
    renderPageList(null);
    return;
  }

  historyList.innerHTML = entries
    .map(
      (entry) => entry.capture ? displayedHistoryDesigns(entry.capture).map((design) => `
        <div class="history-item${isSelectedPage(entry.capture, design.id) ? " active" : ""}" data-history-key="${escapeHtml(entry.key)}">
          <button class="history-select" type="button" data-history-design-id="${escapeHtml(design.id)}" data-history-design-name="${escapeHtml(design.name)}">
            ${pageThumbnailMarkup(design)}
            <span class="history-copy">
              <strong>${escapeHtml(design.name || entry.capture.projectName)}</strong>
              <span>${isDesignDownloaded(design) ? "已加载" : "待加载"} · ${displayDate(entry.capture.capturedAt)}</span>
            </span>
          </button>
          ${isDesignDownloaded(design) ? "" : `<button class="history-download${design.error ? " is-retry" : ""}" type="button"
            data-download-design-id="${escapeHtml(design.id)}" data-download-design-name="${escapeHtml(design.name)}"
            aria-label="${design.error ? "重试下载" : "下载"} ${escapeHtml(design.name)}" title="${design.error ? "重试下载" : "下载页面"}">${iconMarkup(design.error ? RotateCcw : Download, "history-download-icon")}</button>`}
          <button class="history-favorite${isDesignFavorite(entry.capture, design) ? " is-active" : ""}" type="button"
            data-favorite-design-id="${escapeHtml(design.id)}"
            data-favorite-design-name="${escapeHtml(design.name)}"
            aria-label="${isDesignFavorite(entry.capture, design) ? "取消收藏" : "收藏页面"}"
            title="${isDesignFavorite(entry.capture, design) ? "取消收藏" : "收藏页面"}">${iconMarkup(Star, "history-favorite-icon")}</button>
          <button class="history-delete" type="button"
            data-delete-design-id="${escapeHtml(design.id)}"
            data-delete-design-project="${escapeHtml(entry.capture.projectId)}"
            data-delete-design-title="${escapeHtml(design.name)}"
            aria-label="删除 ${escapeHtml(design.name)}" title="删除页面">×</button>
          <button class="history-refresh" type="button"
            data-refresh-history-key="${escapeHtml(entry.key)}"
            aria-label="刷新 ${escapeHtml(design.name)}" title="刷新页面列表">${iconMarkup(RefreshCw, "history-refresh-icon")}</button>
        </div>
      `).join("") : `
        <div
          class="history-item is-${entry.attempt.status}${selectedHistoryKey === entry.key ? " active" : ""}"
          data-history-key="${escapeHtml(entry.key)}"
          title="${escapeHtml(entry.attempt.message)}"
        >
          <button class="history-select" type="button" data-select-history-key="${escapeHtml(entry.key)}">
            <span class="history-thumbnail-count">
              ${entry.attempt.status === "capturing" ? '<span class="history-spinner" aria-hidden="true"></span>' : "!"}
            </span>
            <span class="history-copy">
              <strong>${escapeHtml(attemptName(entry.attempt))}</strong>
              <span>${entry.attempt.status === "capturing" ? `${escapeHtml(entry.attempt.message)} · ${entry.attempt.percent}%` : "抓取失败 · 可重试"}</span>
            </span>
          </button>
          ${entry.attempt.status === "failed" ? `
            <button
              class="history-retry"
              type="button"
              data-retry-history-key="${escapeHtml(entry.key)}"
              aria-label="重试 ${escapeHtml(attemptName(entry.attempt))}"
              title="重新抓取"
            >重试</button>
          ` : ""}
        </div>
      `,
    )
    .join("");
  renderPageList(selectedCapture);
}

function renderPageList(capture: CaptureResult | null) {
  const allDesigns = capture ? displayedHistoryDesigns(capture) : [];
  const query = pageFilterQuery.trim().toLocaleLowerCase();
  const designs = query
    ? allDesigns.filter((design) => design.name.toLocaleLowerCase().includes(query))
    : allDesigns;
  sidebar.classList.toggle("is-page-navigation", allDesigns.length > 0);
  pageListPanel.classList.toggle("hidden", allDesigns.length === 0);
  pageListRefreshButton.disabled = !capture || activeCaptureKey === captureSourceKey(capture.sourceUrl);
  pageListRefreshButton.classList.toggle(
    "is-refreshing",
    Boolean(capture && activeCaptureKey === captureSourceKey(capture.sourceUrl)),
  );
  pageFilterInput.value = pageFilterQuery;
  if (allDesigns.length === 0) {
    pageList.replaceChildren();
    return;
  }
  pageListToggle.querySelector("span")!.textContent = capture?.projectName || "根文件夹";
  pageListToggle.setAttribute("aria-expanded", String(!pageGroupCollapsed));
  pageListToggle.querySelector(".page-list-chevron")!.textContent = pageGroupCollapsed ? "⌄" : "⌃";
  pageList.classList.toggle("is-collapsed", pageGroupCollapsed);
  const groupedView = pageViewMode === "grouped";
  pageListModeButton.innerHTML = iconMarkup(groupedView ? List : ListTree, "page-list-mode-icon");
  pageListModeButton.setAttribute("aria-label", groupedView ? "切换到平铺视图" : "切换到分组视图");
  pageListModeButton.title = groupedView ? "切换到平铺视图" : "切换到分组视图";
  if (pageViewMode === "flat") {
    pageList.innerHTML = renderPageRows(capture, designs, 0);
    return;
  }
  const groupedDesigns = new Map<string, CapturedDesign[]>();
  for (const design of designs) {
    const groupId = design.groupId || "";
    const group = groupedDesigns.get(groupId) || [];
    group.push(design);
    groupedDesigns.set(groupId, group);
  }
  const sectors = capture ? lanhuSectors(capture) : [];
  if (sectors.length) {
    for (const sector of sectors) if (!groupedDesigns.has(sector.id)) groupedDesigns.set(sector.id, []);
    const ordered = new Map<string, CapturedDesign[]>();
    for (const sector of sectors) {
      ordered.set(sector.id, groupedDesigns.get(sector.id) || []);
    }
    const ungrouped = groupedDesigns.get("");
    if (ungrouped?.length) ordered.set("", ungrouped);
    for (const [groupId, group] of groupedDesigns) if (!ordered.has(groupId)) ordered.set(groupId, group);
    groupedDesigns.clear();
    for (const [groupId, group] of ordered) groupedDesigns.set(groupId, group);
  }
  const stateKey = capture?.captureId || "";
  if (pageGroupStateKey !== stateKey) {
    expandedPageGroups.clear();
    const savedGroups = capture ? readExpandedPageGroups(capture) : [];
    for (const groupId of savedGroups) expandedPageGroups.add(groupId);
    pageGroupStateKey = stateKey;
  }
  let pageIndex = 0;
  pageList.innerHTML = [...groupedDesigns.entries()].map(([groupId, group]) => {
    const root = groupId ? group.find((design) => design.id === groupId) : null;
    const sectorName = sectors.find((sector) => sector.id === groupId)?.name;
    const title = sectorName || root?.name || (groupId ? `分组 ${groupId.slice(0, 8)}` : "未分组");
    const expanded = expandedPageGroups.has(groupId);
    const collapsed = !expanded;
    const members = query ? allDesigns.filter((item) => (item.groupId || "") === groupId) : group;
    const downloadedCount = members.filter((design) => capture && pageDownloadComplete(savedPage(capture, design))).length;
    const totalCount = sectors.find((sector) => sector.id === groupId)?.count ?? group.length;
    const rows = collapsed ? "" : renderPageRows(capture, group, pageIndex);
    if (!collapsed) pageIndex += group.length;
    const downloading = activeGroupDownloads.has(designDownloadKey(stateKey, groupId));
    const downloadAction = downloadedCount < members.length
      ? `<button class="page-list-group-download${downloading ? " is-loading" : ""}" type="button" data-download-group-id="${escapeHtml(groupId)}" aria-label="${downloading ? "正在下载分组" : "下载分组内所有页面"}" title="${downloading ? "正在下载分组" : "下载分组内所有页面"}" ${downloading ? "disabled" : ""}>${iconMarkup(downloading ? LoaderCircle : Download, "page-list-group-download-icon")}</button>`
      : "";
    return `<div class="page-list-group-label${collapsed ? " is-collapsed" : ""}" data-toggle-page-group="${escapeHtml(groupId)}" role="button" tabindex="0" aria-expanded="${String(!collapsed)}">
      <span class="page-list-group-main">${iconMarkup(ChevronDown, "page-list-group-chevron")}${iconMarkup(Folder, "page-list-group-icon")}<span>${escapeHtml(title)}</span></span>
      <span class="page-list-group-meta"><span class="page-list-group-count" title="总页面 / 已下载页面"><span class="page-list-group-total">${totalCount}</span><span class="page-list-group-separator"> / </span><span class="page-list-group-downloaded">${downloadedCount}</span></span>${downloadAction}</span>
    </div>${rows}`;
  }).join("");
}

function renderPageRows(capture: CaptureResult | null, designs: CapturedDesign[], startIndex: number): string {
  return designs.map((design, offset) => {
    const index = startIndex + offset;
    const downloading = capture && activeGroupDownloads.has(designDownloadKey(capture.captureId, design.groupId || "")) && !pageDownloadComplete(savedPage(capture, design));
    const individuallyDownloading = capture
      ? activeDesignDownloads.has(designDownloadKey(capture.captureId, design.id))
      : false;
    const loading = downloading || individuallyDownloading;
    const retrying = Boolean(design.error);
    return `
    <div class="page-list-row">
      <button class="page-list-item${capture && isSelectedPage(capture, design.id) && isDesignDownloaded(design) ? " is-active" : ""}"
        type="button" role="tab" aria-selected="${capture ? isSelectedPage(capture, design.id) && isDesignDownloaded(design) : false}"
        data-select-design-id="${escapeHtml(design.id)}" data-select-design-name="${escapeHtml(design.name)}" title="${escapeHtml(design.name)}">
        <span class="page-list-index">${index + 1}</span>
        <span class="page-list-name">${escapeHtml(design.name || `页面 ${index + 1}`)}</span>
      </button>
      ${isDesignDownloaded(design) ? '<span class="page-list-download-spacer" aria-hidden="true"></span>' : loading ? `<span class="page-list-download is-loading" aria-label="正在下载" title="正在下载">${iconMarkup(LoaderCircle, "page-list-download-icon")}</span>` : `<button class="page-list-download${retrying ? " is-retry" : ""}" type="button"
        data-download-design-id="${escapeHtml(design.id)}" data-download-design-name="${escapeHtml(design.name)}"
        aria-label="${retrying ? "重试下载" : "下载"} ${escapeHtml(design.name)}" title="${retrying ? "重试下载" : "下载页面"}">${iconMarkup(retrying ? RotateCcw : Download, "page-list-download-icon")}</button>`}
      <button class="page-list-favorite${capture && isDesignFavorite(capture, design) ? " is-active" : ""}" type="button"
        data-favorite-design-id="${escapeHtml(design.id)}" data-favorite-design-name="${escapeHtml(design.name)}"
        aria-label="${capture && isDesignFavorite(capture, design) ? "取消收藏" : "收藏页面"}"
        title="${capture && isDesignFavorite(capture, design) ? "取消收藏" : "收藏页面"}">${iconMarkup(Star, "page-list-favorite-icon")}</button>
    </div>`;
  }).join("");
}

pageFilterInput.addEventListener("input", () => {
  pageFilterQuery = pageFilterInput.value;
  renderPageList(selectedCapture);
});

pageListRefreshButton.addEventListener("click", refreshSelectedPageList);
pageListModeButton.addEventListener("click", () => {
  pageViewMode = pageViewMode === "flat" ? "grouped" : "flat";
  storeValue(PAGE_VIEW_MODE_STORAGE_KEY, pageViewMode);
  renderPageList(selectedCapture);
});

function expandedGroupsStorageKey(capture: CaptureResult): string {
  return `designbridge.page-groups.v1:${capture.projectId}`;
}

function readExpandedPageGroups(capture: CaptureResult): string[] {
  try {
    const value = JSON.parse(storedValue(expandedGroupsStorageKey(capture)) || "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function persistExpandedPageGroups(capture: CaptureResult | null) {
  if (!capture) return;
  storeValue(expandedGroupsStorageKey(capture), JSON.stringify([...expandedPageGroups]));
}

function isDesignDownloaded(design: CapturedDesign): boolean {
  return Boolean(
    design.localPath || history.some((capture) => capture.designs.some(
      (item) => item.id === design.id && item.localPath && item.error == null,
    )),
  );
}

function designDownloadKey(captureId: string, designId: string): string {
  return `${captureId}:${designId}`;
}

function startDesignDownload(capture: CaptureResult, design: CapturedDesign): boolean {
  const key = designDownloadKey(capture.captureId, design.id);
  if (isDesignDownloaded(design) || activeDesignDownloads.has(key)) {
    console.warn("页面下载已跳过", {
      captureId: capture.captureId,
      designId: design.id,
      downloaded: isDesignDownloaded(design),
      active: activeDesignDownloads.has(key),
    });
    return false;
  }
  activeDesignDownloads.add(key);
  setStatus(design.error ? "正在重试下载页面" : "正在下载页面", "working");
  console.info("开始下载页面", { captureId: capture.captureId, designId: design.id, name: design.name });
  renderPageList(selectedCapture);
  renderHistory();
  void invoke("download_saved_designs", {
    request: { captureId: capture.captureId, designIds: [design.id] },
  }).then((queued) => {
    if (queued === 0) {
      activeDesignDownloads.delete(key);
      renderPageList(selectedCapture);
      renderHistory();
      setStatus("页面没有可下载的资源", "error");
    }
  }).catch((error) => {
    activeDesignDownloads.delete(key);
    console.error("页面下载失败", error);
    renderPageList(selectedCapture);
    renderHistory();
    setStatus(String(error), "error");
  });
  return true;
}

function displayedHistoryDesigns(capture: CaptureResult): CapturedDesign[] {
  hydrateDesignGroups(capture);
  return capture.designs
    .map((design, index) => ({ design, index }))
    .sort((left, right) =>
      Number(isDesignFavorite(capture, right.design)) - Number(isDesignFavorite(capture, left.design))
      || left.index - right.index,
    )
    .map(({ design }) => design);
}

function scrollHistoryEntryIntoView(key: string) {
  window.requestAnimationFrame(() => {
    const item = [...historyList.querySelectorAll<HTMLElement>("[data-history-key]")]
      .find((candidate) => candidate.dataset.historyKey === key);
    item?.scrollIntoView({ block: "nearest" });
  });
}

function renderResultMeta(capture: CaptureResult) {
  const totalSlices = sliceTotal(capture);
  const slices = captureSlices(capture);
  const skipped = skippedSliceCount(slices);
  const failed = slices.filter((slice) => slice.error).length;
  const downloaded = slices.filter((slice) => slice.localPath).length;
  const sliceStatus = totalSlices
    ? slicesComplete(capture)
      ? `${downloaded} / ${totalSlices - skipped} 个切图${skipped ? `，已跳过 ${skipped} 个空白或 1×1 切图` : ""}`
      : `${totalSlices} 个切图后台处理中`
    : "未识别到切图";
  resultMeta.innerHTML = `
    <strong>${escapeHtml(capture.projectName)}</strong>
    <span>${captureLayers(capture).length} 个图层</span>
    <span>${sliceStatus}</span>
    ${capture.failedCount ? `<span class="error-text">${capture.failedCount} 个画板失败</span>` : ""}
    ${failed ? `<span class="error-text">${failed} 个切图失败</span>` : ""}
  `;
}

function resetCanvas() {
  selectedDesignId = null;
  selectedDesignName = null;
  selectedDesignCaptureId = null;
  selectedPageMenuId = null;
  selectedLayerId = null;
  selectedCommentId = null;
  hoveredLayerId = null;
  hitStack = null;
  resultMeta.innerHTML = "";
  designInspector.classList.remove("details-open");
  inspectorDetails.classList.add("hidden");
  showingAllSlices = false;
  panState = null;
  canvasTitle.textContent = "";
  showZoomPresets(false);
  canvasActions.classList.add("hidden");
  canvasBackButton.classList.add("hidden");
  designOverview.classList.add("hidden");
  designOverview.replaceChildren();
  artboardWrap.classList.add("hidden");
  artboardWrap.style.removeProperty("width");
  artboardWrap.style.removeProperty("aspect-ratio");
  artboardScroll.style.removeProperty("--canvas-artboard-width");
  artboardScroll.style.removeProperty("--canvas-artboard-height");
  artboardImage.classList.remove("is-panning", "has-layer");
  artboardImage.alt = "";
  layerHighlight.classList.add("hidden");
  layerMeasurements.replaceChildren();
  layerDetails.replaceChildren();
  canvasZoom = 100;
  zoomInput.value = "100";
  artboardImage.removeAttribute("src");
  sliceOutlines.innerHTML = "";
  commentMarkers.innerHTML = "";
  commentPopover.classList.add("hidden");
  commentPopover.replaceChildren();
  showSliceExportPanel(null);
  canvasPanX = 0;
  canvasPanY = 0;
  canvasPositionInitialized = false;
  activeViewportKey = null;
  applyCanvasPan();
  updatePlatformPicker(null);
  showMcpLinkButton(null);
}

function renderEmptyCapture(state?: { title: string; detail: string }) {
  if (!state) setSelectedHistoryKey(null);
  selectedCapture = null;
  overviewGroupId = null;
  resetCanvas();
  designInspector.classList.add("hidden");
  emptyState.classList.remove("hidden");
  renderPageList(null);
  emptyState.querySelector("strong")!.textContent = state?.title || "暂无抓取结果";
  emptyState.querySelector(":scope > span")!.textContent = state?.detail || "抓取完成的画板会显示在这里";
  renderHistory();
}

function reconcileGroupDownloadStatus() {
  const task = statusDownload;
  if (!task || activeGroupDownloads.has(task.key)) return;

  // Use the same completion criteria as the sidebar, even after navigation.
  const capture = history.find((item) => item.captureId === task.captureId);
  const group = capture?.designs.filter((design) => (design.groupId || "") === task.groupId);
  if (!capture || !group?.length) {
    setStatus("分组下载已停止");
    return;
  }
  const remaining = group.filter((design) => !pageDownloadComplete(savedPage(capture, design))).length;
  if (remaining) {
    setStatus(`${remaining} 页未完成，可重试。${task.firstError}`, "error");
    return;
  }
  setStatus(task.skipped ? `分组下载完成，跳过 ${task.skipped} 个全透明或 1×1 像素切图` : "分组页面和切图下载完成", "success");
}

async function downloadGroup(capture: CaptureResult, groupId: string) {
  const key = designDownloadKey(capture.captureId, groupId);
  if (activeGroupDownloads.has(key)) return;
  const group = capture.designs.filter((design) => (design.groupId || "") === groupId);
  const pending = group.filter((design) => !pageDownloadComplete(savedPage(capture, design)));
  const visible = () => selectedCapture?.captureId === capture.captureId && overviewGroupId === groupId;
  const exists = () => history.some((item) => item.captureId === capture.captureId);
  const task: GroupDownloadStatus = { key, captureId: capture.captureId, groupId, firstError: "", skipped: 0 };
  activeGroupDownloads.add(key);
  try {
    renderPageList(capture);
    for (const [index, design] of pending.entries()) {
      if (!exists()) return;
      if (index === 0 || statusDownload === task) {
        setStatus(`正在下载页面和切图 ${index + 1}/${pending.length}`, "working", task);
      }
      try {
        const url = designPageUrl(capture.sourceUrl, design.id);
        if (!url) throw new Error("无法生成单页链接");
        const page = await invoke<CaptureResult>("download_group_page", { url });
        if (!exists()) return;
        history = dedupeHistory([page, ...history]);
        task.skipped += skippedSliceCount(page.slices);
        if (!pageDownloadComplete(page)) throw new Error(page.designs[0]?.error || "切图未下载完整");
      } catch (error) {
        task.firstError ||= `${design.name}：${String(error)}`;
      }
      if (selectedCapture?.captureId === capture.captureId) renderPageList(selectedCapture);
    }
  } finally {
    activeGroupDownloads.delete(key);
    reconcileGroupDownloadStatus();
    if (selectedCapture?.captureId === capture.captureId) renderPageList(selectedCapture);
  }
  if (visible() && selectedCapture) renderDesignOverview(selectedCapture);
}

pageList.addEventListener("click", (event) => {
  const groupDownloadTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-download-group-id]");
  if (groupDownloadTarget && selectedCapture) {
    event.stopPropagation();
    const groupId = groupDownloadTarget.dataset.downloadGroupId || "";
    if (!selectedDesignId) {
      overviewGroupId = groupId;
      pendingDesignSelection = null;
      resetCanvas();
    }
    void downloadGroup(selectedCapture, groupId);
    return;
  }
  const groupTarget = (event.target as HTMLElement).closest<HTMLElement>("[data-toggle-page-group]");
  if (groupTarget && selectedCapture) {
    const groupId = groupTarget.dataset.togglePageGroup || "";
    const switchingPreview = !selectedDesignId && overviewGroupId !== groupId;
    const expand = switchingPreview || !expandedPageGroups.has(groupId);
    expandedPageGroups.clear();
    if (expand) expandedPageGroups.add(groupId);
    persistExpandedPageGroups(selectedCapture);
    renderPageList(selectedCapture);

    // Sidebar expansion must never close a design or reset its viewport.
    if (switchingPreview) {
      overviewGroupId = groupId;
      renderDesignOverview(selectedCapture);
    }
    return;
  }
  const downloadTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-download-design-id]");
  if (downloadTarget && selectedCapture) {
    event.stopPropagation();
    const designId = downloadTarget.dataset.downloadDesignId || "";
    const design = selectedCapture.designs.find((item) => item.id === designId
      && (!downloadTarget.dataset.downloadDesignName || item.name === downloadTarget.dataset.downloadDesignName));
    if (design) startDesignDownload(selectedCapture, design);
    return;
  }
  const favoriteTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-favorite-design-id]");
  if (favoriteTarget && selectedCapture) {
    toggleDesignFavorite(selectedCapture, favoriteTarget.dataset.favoriteDesignId || "", favoriteTarget.dataset.favoriteDesignName);
    return;
  }
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-select-design-id]");
  if (target?.dataset.selectDesignId && selectedCapture) {
    const design = selectedCapture.designs.find((item) =>
      item.id === target.dataset.selectDesignId
      && (!target.dataset.selectDesignName || item.name === target.dataset.selectDesignName),
    );
    if (design && !isDesignDownloaded(design)) {
      selectDesignPage(target.dataset.selectDesignId, target.dataset.selectDesignName);
      return;
    }
    selectDesignPage(target.dataset.selectDesignId, target.dataset.selectDesignName);
  }
});

pageListToggle.addEventListener("click", () => {
  pageGroupCollapsed = !pageGroupCollapsed;
  renderPageList(selectedCapture);
});

function renderCaptureAttempt(attempt: CaptureAttempt) {
  setSelectedHistoryKey(attempt.key);
  renderEmptyCapture({
    title: attempt.status === "capturing" ? "正在抓取设计稿" : "抓取失败",
    detail: attempt.status === "capturing" ? `${attempt.message}（${attempt.percent}%）` : attempt.message,
  });
}

function paintMarkup(paint: LayerPaint): string {
  const stops = paint.gradientStops || [];
  if (!stops.length) return colorRow(paint);
  const stopRows = stops.map((stop, index) => `
    <div class="gradient-stop-row">
      <button type="button" class="gradient-stop-toggle ${index === 0 ? "text-color-toggle is-first" : "is-placeholder"} ${index === stops.length - 1 ? "is-last" : ""}" ${index === 0 ? 'aria-label="颜色格式" aria-expanded="false"' : 'tabindex="-1" aria-hidden="true"'}>
        <span class="gradient-stop-marker" style="--swatch-color:${safeCssColor(stop.color)}"></span>
        <span class="border-paint-chevron" aria-hidden="true"></span>
      </button>
      ${index === 0 ? `<div class="color-format-menu hidden" role="group" aria-label="选择颜色格式">${Object.entries(colorFormats(stop.color || "transparent", stop.opacity * paint.opacity)?.formats || {}).map(([format, value]) => `<button type="button" data-color-format="${format}" value="${value}"><span>${format}</span><span>${value}</span></button>`).join("")}</div>` : ""}
      <span class="gradient-stop-details">
        <span class="gradient-stop-value"><button type="button" class="gradient-color-value" data-copy-color="${escapeHtml(colorLabel(stop.color))}">${escapeHtml(colorLabel(stop.color))}</button><span>${escapeHtml(`${Math.round(Math.max(0, Math.min(1, stop.opacity * paint.opacity)) * 100)}%`)}</span></span>
        <small>HEX</small>
      </span>
    </div>
  `).join("");
  return `
    <div class="gradient-paint" role="group">
      <div class="gradient-stop-list">${stopRows}</div>
    </div>
  `;
}

function borderMarkup(border: LayerBorder): string {
  const title = border.lineAlignment === "inside" ? "内边框"
    : border.lineAlignment === "outside" ? "外边框"
    : border.lineAlignment === "center" ? "居中边框" : "边框";
  const width = border.width > 0
    ? `<div class="detail-row text-spacing-row"><dt>粗细</dt><dd><span>${unitValue(border.width)}</span></dd></div>`
    : "";
  return colorSection(title, width + colorRow(border));
}

function radiusSummary(radius: LayerRadius): string | null {
  const values = [radius.topLeft, radius.topRight, radius.bottomRight, radius.bottomLeft]
    .filter((value): value is number => value != null);
  if (!values.length) return null;
  const unit = selectedPlatform === "ios" ? "pt" : "dp";
  return values.map((value) => `${numberValue(value)}${unit}`).join(" ");
}

function detailRow(label: string, value: string): string {
  return `<div class="detail-row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function textAlignmentLabel(value: string): string {
  const labels: Record<string, string> = {
    left: "左对齐",
    center: "居中对齐",
    right: "右对齐",
    justify: "两端对齐",
    justified: "两端对齐",
  };
  return labels[value.toLowerCase()] || value;
}

function fontWeightLabel(style: LayerTextStyle): string | null {
  if (style.fontStyle) return style.fontStyle;
  if (style.fontWeight == null) return null;
  const labels: Record<number, string> = {
    100: "Thin",
    200: "Extra Light",
    300: "Light",
    400: "Regular",
    500: "Medium",
    600: "Semi Bold",
    700: "Bold",
    800: "Extra Bold",
    900: "Black",
  };
  return labels[Math.round(style.fontWeight)] || numberValue(style.fontWeight);
}

function textMetricValue(value: number | null, unit: string | null, defaultUnit: string): string | null {
  if (unit?.toUpperCase() === "AUTO") return "normal";
  if (value == null) return null;
  const normalizedUnit = unit?.toLowerCase();
  if (normalizedUnit === "percent" || normalizedUnit === "%") return `${numberValue(value)}%`;
  if (normalizedUnit === "pixel" || normalizedUnit === "pixels" || normalizedUnit === "px") {
    return `${numberValue(value)}px`;
  }
  return `${numberValue(value)}${defaultUnit}`;
}

function colorFormats(value: string, opacityFactor = 1) {
  const color = value.trim();
  let channels: number[];
  let alpha: number;
  const hex = color.match(/^#([a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i);
  const rgb = color.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (hex) {
    const digits = hex[1].length <= 4 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    channels = [0, 2, 4].map((offset) => parseInt(digits.slice(offset, offset + 2), 16));
    alpha = digits.length === 8 ? parseInt(digits.slice(6), 16) / 255 : 1;
  } else if (rgb) {
    channels = rgb.slice(1, 4).map((v) => Math.min(255, Math.round(Number(v))));
    alpha = Math.min(1, Number(rgb[4] ?? 1));
  } else {
    // Let the WebView normalize other CSS forms such as hsl() and percentage RGB.
    if (!CSS.supports("color", color)) return null;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const pixel = ctx.getImageData(0, 0, 1, 1).data;
    channels = Array.from(pixel.slice(0, 3));
    alpha = pixel[3] / 255;
  }
  // Lanhu often stores the same fill opacity both in rgba() and in the
  // paint opacity field. Avoid multiplying that value twice.
  const hasExplicitAlpha = Boolean(rgb?.[4]) || Boolean(hex && hex[1].length === 4 || hex && hex[1].length === 8);
  if (!hasExplicitAlpha || alpha >= 0.999) alpha *= opacityFactor;
  alpha = Math.max(0, Math.min(1, alpha));
  const byte = (n: number) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();
  const digits = channels.map(byte).join("");
  const opacity = byte(alpha * 255);
  const [r, g, b] = channels.map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  const saturation = delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0;
  const hue = !delta ? 0 : max === r ? (g - b) / delta
    : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  const a = Number(alpha.toFixed(3));
  const formats = {
    HEX: `#${digits}`,
    AHEX: `#${opacity}${digits}`,
    HEXA: `#${digits}${opacity}`,
    RGBA: `${channels.join(", ")}, ${a}`,
    HSLA: `${Math.round(hue * 60 + 360) % 360}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%, ${a}`,
  };
  return { formats, swatch: `rgba(${formats.RGBA})`, opacity: `${Math.round(alpha * 100)}%` };
}

let clearCopyFeedback: (() => void) | undefined;

async function copyStyleColor(value: string, target: HTMLElement) {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    try {
      if (!document.execCommand("copy")) return;
    } finally {
      textarea.remove();
    }
  }
  if (!target.isConnected || target.dataset.copyColor !== value) return;
  clearCopyFeedback?.();
  target.classList.add("is-copied");
  const feedback = document.createElement("span");
  feedback.className = "copy-feedback";
  feedback.setAttribute("role", "status");
  feedback.textContent = "复制成功";
  target.append(feedback);
  const clear = () => {
    window.clearTimeout(timer);
    feedback.remove();
    target.classList.remove("is-copied");
    clearCopyFeedback = undefined;
  };
  const timer = window.setTimeout(clear, 1200);
  clearCopyFeedback = clear;
}

function colorRow(style: Pick<LayerTextStyle, "color" | "token"> & { opacity?: number }): string {
  if (!style.color) return "";
  const color = colorFormats(style.color, style.opacity);
  if (!color) return "";
  const hex = color.formats.HEX;
  const options = Object.entries(color.formats).map(([format, value]) => `
    <button type="button" data-color-format="${format}" aria-pressed="${format === "HEX"}" value="${value}">
      <span>${format}</span><span>${value}</span>
    </button>`).join("");
  return `
    <div class="detail-row text-color-row">
      <dt>
        <button type="button" class="text-color-toggle" aria-label="颜色格式" aria-expanded="false">
          <span class="color-swatch" style="--swatch-color:${color.swatch}"></span>
          <span class="border-paint-chevron" aria-hidden="true"></span>
        </button>
        <div class="color-format-menu hidden" role="group" aria-label="选择颜色格式">${options}</div>
      </dt>
      <dd>
        <div class="text-color-card">
          ${style.token ? `<span class="text-color-token">${escapeHtml(style.token)}</span>` : ""}
          <span class="text-color-values"><span><button class="text-color-display" type="button" data-copy-color="${hex}">${hex}</button></span><span class="text-color-opacity">${color.opacity}</span></span>
        </div>
        <small>HEX</small>
      </dd>
    </div>
  `;
}

function textColorSection(styles: LayerTextStyle[]): string {
  const colors = new Map<string, LayerTextStyle>();
  for (const style of styles) {
    if (style.color) colors.set(JSON.stringify([style.color, style.token]), style);
  }
  return colorSection("颜色", Array.from(colors.values(), colorRow).join(""));
}

function colorSection(title: string, rows: string): string {
  if (!rows) return "";
  return `
    <section class="detail-section text-properties color-section">
      <h4>${title}</h4>
      <div class="text-style-group">
        <dl class="detail-table">${rows}</dl>
      </div>
    </section>
  `;
}

function normalizedTextStyles(text: LayerText): LayerTextStyle[] {
  if (text.styles?.length) return text.styles;
  return [{
    content: text.content,
    from: 0,
    to: text.content.length,
    fontFamily: text.fontFamily,
    postScriptName: null,
    fontStyle: null,
    fontSize: text.fontSize,
    fontWeight: text.fontWeight,
    alignment: text.alignment,
    verticalAlignment: null,
    lineHeight: text.lineHeight,
    lineHeightUnit: null,
    letterSpacing: text.letterSpacing,
    letterSpacingUnit: null,
    color: text.color,
    token: text.token,
  }];
}

function textStyleMarkup(style: LayerTextStyle): string {
  const font = style.postScriptName || style.fontFamily;
  const weight = fontWeightLabel(style);
  const fontSize = textMetricValue(style.fontSize, null, selectedPlatform === "ios" ? "pt" : "sp");
  const letterSpacing = textMetricValue(style.letterSpacing, style.letterSpacingUnit, "px");
  const lineHeight = textMetricValue(
    style.lineHeight,
    style.lineHeightUnit,
    selectedPlatform === "ios" ? "pt" : "sp",
  );
  return `
    <section class="text-style-group">
      <dl class="detail-table compact">
        ${font ? detailRow("字体", font) : ""}
        ${weight ? detailRow("字重", weight) : ""}
        ${style.alignment ? detailRow("对齐", textAlignmentLabel(style.alignment)) : ""}
        ${colorRow(style)}
        ${fontSize ? detailRow("字号", fontSize) : ""}
        ${letterSpacing ? `<div class="detail-row text-spacing-row">
          <dt>空间</dt><dd><span>${escapeHtml(letterSpacing)}</span><small>字间距</small></dd>
        </div>` : ""}
        ${lineHeight ? detailRow("行高", lineHeight) : ""}
        ${detailRow("内容", style.content)}
      </dl>
    </section>
  `;
}

function commentShortDate(value: string | null): string {
  if (!value) return "时间未知";
  const numericValue = Number(value);
  const date = Number.isFinite(numericValue)
    ? new Date(numericValue < 1_000_000_000_000 ? numericValue * 1000 : numericValue)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric" }).format(date);
}

function commentAuthorBadge(author: string): string {
  const characters = Array.from(author.trim());
  return characters.slice(Math.max(0, characters.length - 2)).join("") || "评论";
}

function commentPoint(comment: DesignComment, coordinate: PlatformFrame): { x: number; y: number } | null {
  if (comment.x == null || comment.y == null) return null;
  const sourceWidth = comment.sourceWidth || coordinate.width;
  const sourceHeight = comment.sourceHeight || coordinate.height;
  if (sourceWidth <= 0 || sourceHeight <= 0) return null;
  return {
    x: (comment.x / sourceWidth) * coordinate.width,
    y: (comment.y / sourceHeight) * coordinate.height,
  };
}

function renderCommentMarkers(capture: CaptureResult | null) {
  commentMarkers.replaceChildren();
  const design = currentDesign(capture);
  const coordinate = androidFrame(design || undefined);
  if (!design || !coordinate) return;

  const fragment = document.createDocumentFragment();
  for (const comment of designComments(design)) {
    const point = commentPoint(comment, coordinate);
    if (!point) continue;
    const left = (point.x / coordinate.width) * 100;
    const top = (point.y / coordinate.height) * 100;
    if (left < 0 || left > 100 || top < 0 || top > 100) continue;

    const marker = document.createElement("button");
    marker.type = "button";
    marker.className = "comment-marker";
    marker.classList.toggle("selected", comment.id === selectedCommentId);
    marker.dataset.commentId = comment.id;
    marker.style.left = `${left}%`;
    marker.style.top = `${top}%`;
    marker.textContent = String(comment.index);
    marker.title = `${comment.author}: ${comment.content}`;
    marker.setAttribute("aria-label", `评论 ${comment.index}：${comment.content}`);
    fragment.append(marker);
  }
  commentMarkers.append(fragment);
}

function positionCommentPopover() {
  if (commentPopover.classList.contains("hidden") || !selectedCommentId) return;
  const marker = commentMarkers.querySelector<HTMLElement>(
    `[data-comment-id="${CSS.escape(selectedCommentId)}"]`,
  );
  if (!marker) return;
  const containerBounds = artboardScroll.getBoundingClientRect();
  const markerBounds = marker.getBoundingClientRect();
  const popoverBounds = commentPopover.getBoundingClientRect();
  const gap = 16;
  const edge = 12;
  let side: "left" | "right" = "right";
  let left = markerBounds.right - containerBounds.left + gap;
  if (left + popoverBounds.width > containerBounds.width - edge) {
    side = "left";
    left = markerBounds.left - containerBounds.left - popoverBounds.width - gap;
  }
  left = Math.max(edge, Math.min(left, containerBounds.width - popoverBounds.width - edge));
  const preferredTop = markerBounds.top - containerBounds.top - 64;
  const top = Math.max(edge, Math.min(preferredTop, containerBounds.height - popoverBounds.height - edge));
  commentPopover.dataset.side = side;
  commentPopover.style.left = `${left}px`;
  commentPopover.style.top = `${top}px`;
}

function renderCommentPopover(comment: DesignComment) {
  const replies = comment.replies || [];
  commentPopover.innerHTML = `
    <header class="comment-popover-header">
      <div>
        <strong>评论</strong>
        <span>${escapeHtml(comment.versionName || "当前版本")}</span>
      </div>
    </header>
    <div class="comment-thread">
      <span class="comment-avatar">${escapeHtml(commentAuthorBadge(comment.author))}</span>
      <div class="comment-thread-content">
        <div class="comment-byline">
          <strong>${escapeHtml(comment.author)}</strong>
          <span>${escapeHtml(commentShortDate(comment.createdAt))}</span>
        </div>
        <p>${escapeHtml(comment.content)}</p>
        ${replies.map((reply) => `
          <div class="comment-reply">
            <div class="comment-byline">
              <strong>${escapeHtml(reply.author)}</strong>
              <span>${escapeHtml(commentShortDate(reply.createdAt))}</span>
            </div>
            <p>${escapeHtml(reply.content)}</p>
          </div>
        `).join("")}
      </div>
    </div>
  `;
  commentPopover.classList.remove("hidden");
  window.requestAnimationFrame(positionCommentPopover);
}

function renderSliceOutlines(capture: CaptureResult | null) {
  sliceOutlines.replaceChildren();
  if (!capture) return;
  const coordinate = androidFrame(currentDesign(capture) || undefined);
  if (!coordinate) return;

  const fragment = document.createDocumentFragment();
  for (const layer of captureLayers(capture)) {
    const frame = layer.frame;
    if (!layer.visible || !layer.hasSlice || !frame || frame.width <= 0 || frame.height <= 0) continue;
    const left = Math.max(0, frame.x);
    const top = Math.max(0, frame.y);
    const right = Math.min(coordinate.width, frame.x + frame.width);
    const bottom = Math.min(coordinate.height, frame.y + frame.height);
    if (right <= left || bottom <= top) continue;

    const outline = document.createElement("span");
    outline.className = "slice-outline";
    outline.style.left = `${(left / coordinate.width) * 100}%`;
    outline.style.top = `${(top / coordinate.height) * 100}%`;
    outline.style.width = `${((right - left) / coordinate.width) * 100}%`;
    outline.style.height = `${((bottom - top) / coordinate.height) * 100}%`;
    fragment.append(outline);
  }
  sliceOutlines.append(fragment);
}

function sliceLayers(capture: CaptureResult): InspectableLayer[] {
  return captureLayers(capture).filter((layer) =>
    layer.visible && layer.hasSlice && layer.frame && layer.frame.width > 0 && layer.frame.height > 0,
  );
}

function renderAllSlicesPanel(capture: CaptureResult) {
  const layers = sliceLayers(capture);
  const storedFormat = storedValue("designbridge.slice-export.format");
  const format = storedFormat === "png" || storedFormat === "jpg" || storedFormat === "webp" ? storedFormat : "webp";
  const storedScales = (() => {
    try {
      const value = JSON.parse(storedValue("designbridge.slice-export.android-scales") || "null");
      return Array.isArray(value) && value.length > 0 ? value : ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"];
    } catch {
      return ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"];
    }
  })();
  inspectorDetails.classList.remove("hidden");
  designInspector.classList.add("details-open");
  layerDetails.innerHTML = `
    <section class="all-slices-panel">
      <div class="all-slices-heading">
        <h3>切图</h3>
      </div>
      <label class="all-slices-select-all">
        <input type="checkbox" checked data-all-slices-select-all />
        <span class="all-slice-check" aria-hidden="true">✓</span>
        <span>全选</span>
        <span class="all-slices-selected">已选 ${layers.length} 个切图</span>
      </label>
      <div class="all-slices-list">
        ${layers.map((layer, index) => {
          const slices = captureSlices(capture);
          const slice = slices.find((item) => item.id === layer.id)
            || slices.find((item) => item.name === layer.name);
          const source = localImageSource(slice?.localPath || null);
          const size = imageSize(slice?.width ?? layer.frame?.width ?? null, slice?.height ?? layer.frame?.height ?? null);
          return `
            <button class="all-slice-item" type="button" data-all-slice-index="${index}">
              <span class="all-slice-check" aria-hidden="true">✓</span>
              <span class="all-slice-image">${source ? `<img src="${escapeHtml(source)}" alt="" />` : ""}</span>
              <span class="all-slice-copy">
                <strong title="${escapeHtml(slice?.name || layer.name)}">${escapeHtml(slice?.name || layer.name)}</strong>
                <small>${escapeHtml(size)}</small>
              </span>
            </button>
          `;
        }).join("")}
      </div>
    </section>
    <section class="all-slices-download">
      <div class="all-slices-download-heading">
        <h3>下载配置</h3>
        <button class="all-slices-download-toggle" type="button" aria-label="展开或收起下载配置" aria-expanded="true" data-toggle-all-slices-download>⌄</button>
      </div>
      <div class="all-slices-download-body">
      <div class="all-slices-controls">
        <label>
          <span>下载切图样式</span>
          <select data-all-slices-format>
            <option value="png" ${format === "png" ? "selected" : ""}>PNG</option>
            <option value="jpg" ${format === "jpg" ? "selected" : ""}>JPG</option>
            <option value="webp" ${format === "webp" ? "selected" : ""}>WEBP</option>
          </select>
        </label>
        <label>
          <span>切图使用平台</span>
          <select data-all-slices-platform>
            <option value="ios">iOS</option>
            <option value="android" selected>Android</option>
          </select>
        </label>
      </div>
      <div class="all-slices-scale-list">
        ${["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"].map((scale) => `
          <label data-scale-option="${scale}">
            <input type="checkbox" value="${scale}" data-all-slices-scale ${storedScales.includes(scale) ? "checked" : ""} />
            <span data-scale-label>${scale === "mdpi" ? "mipmap-mdpi" : `mipmap-${scale}`}</span>
          </label>
        `).join("")}
      </div>
      <button class="slice-download-button all-slices-download-button" type="button" data-all-slices-download>
        确定
      </button>
      </div>
      <button class="slice-download-button all-slices-collapsed-download-button" type="button" data-all-slices-download>
        下载 ${layers.length} 个切图
      </button>
    </section>
  `;
  showSliceExportPanel(null);
}

function updateAllSlicesPlatformLabels(platform: string) {
  const ios = platform === "ios";
  const labels = ios
    ? ["标准点 @1x", "视网膜 @2x", "高清视网膜 @3x"]
    : ["mipmap-mdpi", "mipmap-hdpi", "mipmap-xhdpi", "mipmap-xxhdpi", "mipmap-xxxhdpi"];
  const scales = ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"];
  const storageKey = `designbridge.slice-export.${ios ? "ios" : "android"}-scales`;
  let selected: string[];
  try {
    const value = JSON.parse(storedValue(storageKey) || "null");
    selected = Array.isArray(value) ? value : (ios ? scales.slice(0, 3) : scales);
  } catch {
    selected = ios ? scales.slice(0, 3) : scales;
  }
  for (const option of layerDetails.querySelectorAll<HTMLElement>("[data-scale-option]")) {
    const index = scales.indexOf(option.dataset.scaleOption || "");
    option.hidden = ios && index > 2;
    const input = option.querySelector<HTMLInputElement>("input[data-all-slices-scale]");
    if (input) input.checked = selected.includes(input.value);
    const label = option.querySelector<HTMLElement>("[data-scale-label]");
    if (label && index >= 0) label.textContent = labels[ios ? index : index] || "";
  }
}

function persistAllSlicesScales() {
  const platform = layerDetails.querySelector<HTMLSelectElement>("[data-all-slices-platform]")?.value === "ios" ? "ios" : "android";
  const selected = [...layerDetails.querySelectorAll<HTMLInputElement>("input[data-all-slices-scale]:checked")]
    .map((input) => input.value);
  localStorage.setItem(`designbridge.slice-export.${platform}-scales`, JSON.stringify(selected));
}

function showAllSlices(capture: CaptureResult) {
  showingAllSlices = true;
  selectedLayerId = null;
  layerHighlight.classList.add("hidden");
  selectedCommentId = null;
  hitStack = null;
  renderSliceOutlines(capture);
  renderAllSlicesPanel(capture);
}

function renderLayerSelection() {
  const capture = selectedCapture;
  if (!capture) {
    showSliceExportPanel(null);
    return;
  }
  if (showingAllSlices && !selectedLayerId && !selectedCommentId) {
    renderAllSlicesPanel(capture);
    return;
  }
  showingAllSlices = false;
  const layers = captureLayers(capture);
  const layer = layers.find((item) => item.id === selectedLayerId) || null;
  const design = currentDesign(capture);
  const comment = designComments(design).find((item) => item.id === selectedCommentId) || null;
  showMcpLinkButton(design ? designMcpTarget(capture, design, layer) : null);

  layerHighlight.classList.add("hidden");
  if (comment) {
    designInspector.classList.remove("details-open");
    inspectorDetails.classList.add("hidden");
    layerDetails.innerHTML = "";
    showSliceExportPanel(null);
    renderCommentMarkers(capture);
    renderCommentPopover(comment);
    return;
  }
  commentPopover.classList.add("hidden");
  commentPopover.replaceChildren();
  if (!layer) {
    designInspector.classList.remove("details-open");
    inspectorDetails.classList.add("hidden");
    layerDetails.innerHTML = "";
    showSliceExportPanel(null);
    scheduleInspectorFit();
    renderCommentMarkers(capture);
    return;
  }

  designInspector.classList.add("details-open");
  inspectorDetails.classList.remove("hidden");
  scheduleInspectorFit();

  const coordinate = androidFrame(currentDesign(capture) || undefined);
  if (layer.frame && coordinate && layer.frame.width > 0 && layer.frame.height > 0) {
    const left = Math.max(0, layer.frame.x);
    const top = Math.max(0, layer.frame.y);
    const right = Math.min(coordinate.width, layer.frame.x + layer.frame.width);
    const bottom = Math.min(coordinate.height, layer.frame.y + layer.frame.height);
    if (right > left && bottom > top) {
      layerHighlight.style.left = `${(left / coordinate.width) * 100}%`;
      layerHighlight.style.top = `${(top / coordinate.height) * 100}%`;
      layerHighlight.style.width = `${((right - left) / coordinate.width) * 100}%`;
      layerHighlight.style.height = `${((bottom - top) / coordinate.height) * 100}%`;
      const unit = selectedPlatform === "ios" ? "pt" : "dp";
      layerHighlightWidth.textContent = `${numberValue(layer.frame.width)}${unit}`;
      layerHighlightHeight.textContent = `${numberValue(layer.frame.height)}${unit}`;
      layerHighlight.classList.toggle("is-slice", Boolean(layer.hasSlice));
      layerHighlight.classList.remove("hidden");
    }
  }

  const frameRows = layer.frame
    ? `
      <div class="detail-row">
        <dt>位置</dt>
        <dd class="detail-value-pair"><span>${unitValue(layer.frame.x)}</span><span>${unitValue(layer.frame.y)}</span></dd>
      </div>
      <div class="detail-row">
        <dt>大小</dt>
        <dd class="detail-value-pair"><span>${unitValue(layer.frame.width)}</span><span>${unitValue(layer.frame.height)}</span></dd>
      </div>
    `
    : detailRow("Frame", "无有效坐标");
  const isTextLayer = layer.layerType === "textLayer";
  const borders = layer.borders.map(borderMarkup).join("");
  const effects = [
    ...layer.shadows.map(
      (shadow) => `${shadow.shadowType} ${numberValue(shadow.offsetX)}, ${numberValue(shadow.offsetY)}, ${numberValue(shadow.blur)}dp`,
    ),
    ...layer.blurs.map((blur) => `${blur.blurType} ${numberValue(blur.radius)}dp`),
  ];
  const textStyles = layer.text ? normalizedTextStyles(layer.text) : [];
  const slice = slicesForLayer(capture, layer)[0] || null;
  const hasComponentStyle = layer.fills.length > 0 || layer.borders.length > 0
    || Object.values(layer.radius).some((value) => value > 0) || layer.shadows.length > 0 || layer.blurs.length > 0;
  const isSliceLayer = !isTextLayer && (layer.hasSlice || Boolean(slice)) && !hasComponentStyle;
  const radius = isTextLayer || isSliceLayer ? null : radiusSummary(layer.radius);
  const text = layer.text
    ? `
      <div class="style-subsection text-properties">
        <h4>文本</h4>
        ${textStyles.map(textStyleMarkup).join("")}
      </div>
    `
    : "";

  layerDetails.innerHTML = `
    <section class="detail-section${isSliceLayer ? " slice-layer-section" : ""}">
      <div class="detail-heading">
        <h3>组件</h3>
      </div>
      <div class="component-name" title="${escapeHtml(layer.name)}">${escapeHtml(layer.name)}</div>
    </section>
    <section class="detail-section${isSliceLayer ? " slice-layer-section" : ""}">
      <h3>样式信息</h3>
      <dl class="detail-table">
        ${detailRow("图层", layer.name)}
        ${frameRows}
        ${detailRow("不透明度", `${Math.round(layer.opacity * 100)}%`)}
        ${layer.rotation !== 0 ? detailRow("旋转", `${numberValue(layer.rotation)}°`) : ""}
        ${radius ? detailRow("圆角", radius) : ""}
      </dl>
      ${effects.length ? `<div class="style-subsection"><h4>效果</h4><p class="effect-copy">${effects.map(escapeHtml).join("<br>")}</p></div>` : ""}
      ${text}
    </section>
    ${isTextLayer ? textColorSection(textStyles) : colorSection("颜色", layer.fills.map(paintMarkup).join(""))}
    ${borders}
  `;

  const sliceIndex = slice ? captureSlices(capture).indexOf(slice) : -1;
  const designDataCapture = design ? captureForDesignData(capture, design) : capture;
  showSliceExportPanel(isTextLayer || (!layer.hasSlice && !slice) ? null : {
    captureId: designDataCapture.captureId,
    layerId: layer.id,
    layerName: layer.name,
    layerWidth: layer.frame?.width ?? null,
    layerHeight: layer.frame?.height ?? null,
    hasSlice: layer.hasSlice,
    pending: layer.hasSlice && !slicesComplete(capture),
    platform: selectedPlatform,
    slice: slice
      ? {
          id: slice.id,
          name: slice.name,
          src: localImageSource(slice.localPath),
          width: slice.width,
          height: slice.height,
          error: slice.skipped ? "已跳过全透明或 1×1 像素切图，无法导出" : slice.error,
        }
      : null,
    onPlatformChange: changeTargetPlatform,
    onPreview: () => {
      if (sliceIndex >= 0) showPreview(`slice-${sliceIndex}`);
    },
    onShowAllSlices: () => showAllSlices(capture),
  });
  renderCommentMarkers(capture);
  renderLayerMeasurements();
}

function renderCapture(capture: CaptureResult) {
  overviewGroupId = null;
  setSelectedHistoryKey(captureSourceKey(capture.sourceUrl));
  selectedCapture = capture;
  resetCanvas();
  emptyState.classList.add("hidden");
  designInspector.classList.remove("hidden");
  scheduleInspectorFit();
  renderHistory();

  // A project response describes the sidebar. Only an actual single-page
  // capture should open a design without a user selection.
  if (isSinglePageSource(capture.sourceUrl) && capture.designs.length === 1) {
    const design = capture.designs[0];
    if (design.localPath && !design.error) {
      selectDesignPage(design.id, design.name, true);
    }
  }
}

function renderDesignOverview(capture: CaptureResult, force = false) {
  const selectedGroupDesigns = capture.designs.filter((design) =>
    (design.groupId || "") === overviewGroupId,
  );
  const overview = !isSinglePageSource(capture.sourceUrl)
    && overviewGroupId !== null
    && selectedGroupDesigns.length > 0
    && (force || selectedGroupDesigns.every((design) => isDesignDownloaded(design)));
  if (!overview) {
    if (!selectedDesignId) resetCanvas();
    return;
  }
  const scrollTop = designOverview.scrollTop;
  resetCanvas();
  renderPageList(capture);
  designOverview.classList.remove("hidden");
  canvasActions.classList.remove("hidden");
  canvasTitle.textContent = capture.projectName;
  const key = JSON.stringify([capture.captureId, overviewGroupId]);
  const previousTop = designOverview.dataset.group === key ? scrollTop : 0;
  designOverview.dataset.group = key;
  const designs = displayedHistoryDesigns(capture).filter((design) => (design.groupId || "") === overviewGroupId);
  designOverview.innerHTML = designs.map((design) => `
    <button class="design-overview-item" type="button" data-overview-design-id="${escapeHtml(design.id)}" data-overview-design-name="${escapeHtml(design.name)}" title="${escapeHtml(design.name)}">
      <span class="design-overview-label">${escapeHtml(design.name)}</span>
      <span class="design-overview-preview"><img src="${escapeHtml(design.remoteUrl)}" alt="" loading="lazy" draggable="false" /></span>
    </button>`).join("");
  applyCanvasZoom();
  designOverview.scrollTop = previousTop;
}

designOverview.addEventListener("click", (event) => {
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-overview-design-id]");
  if (!target) return;
  selectDesignPage(target.dataset.overviewDesignId || "", target.dataset.overviewDesignName);
});

function renderLayerMeasurements() {
  layerMeasurements.replaceChildren();
  layerMeasurements.classList.add("hidden");
  layerHighlightWidth.classList.remove("hidden");
  layerHighlightHeight.classList.remove("hidden");
  if (!selectedCapture || !selectedLayerId || !hoveredLayerId || selectedLayerId === hoveredLayerId) return;
  const coordinate = currentCoordinate();
  const selected = captureLayers(selectedCapture).find((layer) => layer.id === selectedLayerId)?.frame;
  const hovered = captureLayers(selectedCapture).find((layer) => layer.id === hoveredLayerId)?.frame;
  if (!coordinate || !selected || !hovered) return;

  const items: string[] = [];
  const unit = selectedPlatform === "ios" ? "pt" : "dp";
  const addHorizontal = (start: number, end: number, y: number) => {
    if (end - start <= 0.01) return;
    items.push(`<span class="layer-measurement horizontal" style="left:${(start / coordinate.width) * 100}%;top:${(y / coordinate.height) * 100}%;width:${((end - start) / coordinate.width) * 100}%"><b>${numberValue(end - start)}${unit}</b></span>`);
  };
  const addVertical = (start: number, end: number, x: number) => {
    if (end - start <= 0.01) return;
    items.push(`<span class="layer-measurement vertical" style="left:${(x / coordinate.width) * 100}%;top:${(start / coordinate.height) * 100}%;height:${((end - start) / coordinate.height) * 100}%"><b>${numberValue(end - start)}${unit}</b></span>`);
  };
  const selectedRight = selected.x + selected.width;
  const selectedBottom = selected.y + selected.height;
  const hoveredRight = hovered.x + hovered.width;
  const hoveredBottom = hovered.y + hovered.height;
  const overlapY = Math.min(hoveredBottom, selectedBottom) - Math.max(hovered.y, selected.y);
  const overlapX = Math.min(hoveredRight, selectedRight) - Math.max(hovered.x, selected.x);
  const horizontalAnchor = overlapY > 0
    ? Math.max(hovered.y, selected.y) + overlapY / 2
    : (selected.y + selected.height / 2);
  const verticalAnchor = overlapX > 0
    ? Math.max(hovered.x, selected.x) + overlapX / 2
    : (selected.x + selected.width / 2);
  if (overlapY > 0) {
    if (hovered.x < selected.x) addHorizontal(hovered.x, selected.x, horizontalAnchor);
    if (hoveredRight > selectedRight) addHorizontal(selectedRight, hoveredRight, horizontalAnchor);
  } else if (hovered.x >= selectedRight) {
    addHorizontal(selectedRight, hovered.x, horizontalAnchor);
  } else if (selected.x >= hoveredRight) {
    addHorizontal(hoveredRight, selected.x, horizontalAnchor);
  }
  if (overlapX > 0) {
    if (hovered.y < selected.y) addVertical(hovered.y, selected.y, verticalAnchor);
    if (hoveredBottom > selectedBottom) addVertical(selectedBottom, hoveredBottom, verticalAnchor);
  } else if (hovered.y >= selectedBottom) {
    addVertical(selectedBottom, hovered.y, verticalAnchor);
  } else if (selected.y >= hoveredBottom) {
    addVertical(hoveredBottom, selected.y, verticalAnchor);
  }
  if (!items.length) return;
  layerMeasurements.innerHTML = items.join("");
  layerMeasurements.classList.remove("hidden");
  layerHighlightWidth.classList.add("hidden");
  layerHighlightHeight.classList.add("hidden");
}

function updateCapturedSlices(capture: CaptureResult) {
  const key = captureSourceKey(capture.sourceUrl);
  const previous = history.find((item) => captureSourceKey(item.sourceUrl) === key);
  const mergedCapture = previous ? mergeCaptureData(previous, capture) : capture;
  for (const design of mergedCapture.designs) {
    if (isDesignDownloaded(design) || design.error != null) {
      activeDesignDownloads.delete(designDownloadKey(mergedCapture.captureId, design.id));
    }
  }
  history = dedupeHistory([mergedCapture, ...history.filter((item) => captureSourceKey(item.sourceUrl) !== key)]);
  if (selectedHistoryKey === key) {
    selectedCapture = mergedCapture;
    if (selectedDesignId && !mergedCapture.designs.some((item) =>
      item.id === selectedDesignId
      && (!selectedDesignName || item.name === selectedDesignName)
      && item.localPath
      && item.error == null,
    )) {
      selectedDesignId = currentDesign(mergedCapture)?.id || null;
      selectedDesignName = currentDesign(mergedCapture)?.name || null;
      selectedDesignCaptureId = currentDesign(mergedCapture)?.id ? mergedCapture.captureId : null;
    }
    if (activeViewportKey) {
      renderResultMeta(mergedCapture);
      updatePlatformPicker(mergedCapture);
      renderSliceOutlines(mergedCapture);
      renderCommentMarkers(mergedCapture);
      renderLayerSelection();
    }
    renderPageList(mergedCapture);
    if (overviewGroupId !== null) renderDesignOverview(mergedCapture);
    const selectedPage = selectedDesignId
      ? mergedCapture.designs.find((design) =>
        design.id === selectedDesignId && (!selectedDesignName || design.name === selectedDesignName),
      )
      : null;
    if (selectedPage?.localPath && selectedPage.id === selectedDesignId) {
      pendingDesignSelection = null;
      selectDesignPage(selectedPage.id, selectedPage.name, true);
      return;
    }
    if (
      selectedPage?.localPath
      && !selectedPage.layers?.length
      && mergedCapture.designs.length > 1
      && !activeCaptureKey
      && !pendingDesignSelection
    ) {
      selectDesignPage(selectedPage.id, selectedPage.name);
    }
  }
  renderHistory();
}

function mergeCaptureData(previous: CaptureResult, incoming: CaptureResult): CaptureResult {
  if (previous.captureId !== incoming.captureId) return incoming;
  const previousById = new Map(previous.designs.map((design) => [design.id, design]));
  const designs = incoming.designs.map((design) => {
    const old = previousById.get(design.id);
    return old ? mergeDesignData(old, design) : design;
  });
  return {
    ...previous,
    ...incoming,
    rawMetadata: [ ...(previous.rawMetadata || []), ...(incoming.rawMetadata || []) ],
    layers: incoming.layers?.length ? incoming.layers : previous.layers,
    slices: incoming.slices?.length ? incoming.slices : previous.slices,
    designs,
  };
}

function mergeDesignData(previous: CapturedDesign, incoming: CapturedDesign): CapturedDesign {
  return {
    ...previous,
    ...incoming,
    groupId: incoming.groupId || previous.groupId || null,
    localPath: incoming.localPath || previous.localPath || null,
    layers: incoming.layers?.length ? incoming.layers : previous.layers,
    slices: incoming.slices?.length ? incoming.slices : previous.slices,
  };
}

function mergePageIntoCapture(parent: CaptureResult, page: CaptureResult): CaptureResult {
  const incoming = page.designs[0];
  if (!incoming) return parent;
  const hasDesign = parent.designs.some((design) => design.id === incoming.id);
  return {
    ...parent,
    rawMetadata: [...(parent.rawMetadata || []), ...(page.rawMetadata || [])],
    designs: hasDesign
      ? parent.designs.map((design) =>
        design.id === incoming.id ? mergeDesignData(design, incoming) : design,
      )
      : [...parent.designs, incoming],
  };
}

function updateSinglePageSlices(capture: CaptureResult): CaptureResult | null {
  if (!isSinglePageSource(capture.sourceUrl)) return null;
  const incoming = capture.designs[0];
  const parent = findParentCaptureForPage(capture);
  if (!parent) return null;

  if (incoming) {
    const mergedParent = mergePageIntoCapture(parent, capture);
    history = dedupeHistory([
      mergedParent,
      capture,
      ...history.filter((item) => item.captureId !== capture.captureId && item.captureId !== parent.captureId),
    ]);
    if (selectedCapture?.captureId === parent.captureId) selectedCapture = mergedParent;
    return mergedParent;
  }
  return parent;
}

function layersAtPoint(capture: CaptureResult, x: number, y: number): InspectableLayer[] {
  return captureLayers(capture)
    .filter((layer) => {
      const frame = layer.frame;
      return Boolean(
        layer.visible &&
          frame &&
          frame.width > 0 &&
          frame.height > 0 &&
          x >= frame.x &&
          x <= frame.x + frame.width &&
          y >= frame.y &&
          y <= frame.y + frame.height,
      );
    })
    .sort((a, b) => {
      if (a.hasSlice !== b.hasSlice) return a.hasSlice ? -1 : 1;
      const areaA = (a.frame?.width || 0) * (a.frame?.height || 0);
      const areaB = (b.frame?.width || 0) * (b.frame?.height || 0);
      if (Math.abs(areaA - areaB) > 0.01) return areaA - areaB;
      if (a.depth !== b.depth) return b.depth - a.depth;
      return b.order - a.order;
    });
}

function hasReliableRectHitArea(layer: InspectableLayer, coordinate: PlatformFrame | null): boolean {
  const frame = layer.frame;
  if (!frame) return false;
  if (layer.hasSlice || layer.isAsset || layer.text) return true;

  const extendsOutsideArtboard =
    coordinate &&
    (frame.x < -0.5 ||
      frame.y < -0.5 ||
      frame.x + frame.width > coordinate.width + 0.5 ||
      frame.y + frame.height > coordinate.height + 0.5);
  if (layer.layerType === "shapeLayer" && extendsOutsideArtboard) {
    return false;
  }

  const largestBorder = layer.borders.reduce((width, border) => Math.max(width, border.width), 0);
  const isSparseStrokeBounds =
    layer.layerType === "shapeLayer" &&
    layer.fills.length === 0 &&
    largestBorder > 0 &&
    frame.width >= 32 &&
    frame.height >= 32 &&
    frame.width * frame.height >= 4096 &&
    frame.width > largestBorder * 12 &&
    frame.height > largestBorder * 12;

  return !isSparseStrokeBounds;
}

function selectableLayersAtPoint(capture: CaptureResult, x: number, y: number): InspectableLayer[] {
  const coordinate = currentCoordinate();
  const layers = layersAtPoint(capture, x, y).filter((layer) => hasReliableRectHitArea(layer, coordinate));
  const artboardArea = coordinate ? coordinate.width * coordinate.height : 0;
  const hasMeaningfulLayer = layers.some((layer) => {
    const frame = layer.frame;
    const area = frame ? frame.width * frame.height : 0;
    const coversArtboard = artboardArea > 0 && area / artboardArea >= 0.85;
    return layer.depth > 0 && (!coversArtboard || layer.hasSlice || Boolean(layer.text));
  });
  return hasMeaningfulLayer ? layers : [];
}

function isLayerAncestor(capture: CaptureResult, ancestorId: string, layerId: string): boolean {
  let current = captureLayers(capture).find((layer) => layer.id === layerId);
  const visited = new Set<string>();
  while (current?.parentId && !visited.has(current.parentId)) {
    if (current.parentId === ancestorId) return true;
    visited.add(current.parentId);
    current = captureLayers(capture).find((layer) => layer.id === current?.parentId);
  }
  return false;
}

function distanceToFrame(frame: LayerFrame, x: number, y: number): number {
  const dx = x < frame.x ? frame.x - x : x > frame.x + frame.width ? x - (frame.x + frame.width) : 0;
  const dy = y < frame.y ? frame.y - y : y > frame.y + frame.height ? y - (frame.y + frame.height) : 0;
  return Math.hypot(dx, dy);
}

function colorAlpha(value: string | null): number {
  if (!value) return 0;
  const rgba = value.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\s*\)$/i);
  if (rgba) return Number(rgba[1]);
  const hex = value.trim().match(/^#([\da-f]{8})$/i);
  if (hex) return Number.parseInt(hex[1].slice(6), 16) / 255;
  return 1;
}

function hasVisibleLayerPaint(layer: InspectableLayer): boolean {
  if (layer.opacity <= 0) return false;
  const visibleFill = layer.fills.some((paint) => paint.opacity > 0 && colorAlpha(paint.color) > 0);
  const visibleBorder = layer.borders.some((border) => border.opacity > 0 && border.width > 0 && colorAlpha(border.color) > 0);
  const visibleShadow = layer.shadows.some((shadow) => colorAlpha(shadow.color) > 0 && shadow.blur > 0);
  return visibleFill || visibleBorder || visibleShadow || Boolean(layer.text) || layer.isAsset;
}

function designPointAt(clientX: number, clientY: number) {
  const capture = selectedCapture;
  if (!capture) return null;
  const coordinate = currentCoordinate();
  if (!coordinate) return null;
  const bounds = artboardImage.getBoundingClientRect();
  if (
    bounds.width <= 0 ||
    bounds.height <= 0 ||
    clientX < bounds.left ||
    clientX > bounds.right ||
    clientY < bounds.top ||
    clientY > bounds.bottom
  ) {
    return null;
  }
  return {
    capture,
    coordinate,
    bounds,
    x: ((clientX - bounds.left) / bounds.width) * coordinate.width,
    y: ((clientY - bounds.top) / bounds.height) * coordinate.height,
  };
}

function clearLayerSelection() {
  if (!selectedLayerId && !selectedCommentId && !hitStack) return;
  selectedLayerId = null;
  selectedCommentId = null;
  hoveredLayerId = null;
  hitStack = null;
  renderLayerMeasurements();
  renderLayerSelection();
}

function selectLayerAt(clientX: number, clientY: number) {
  const point = designPointAt(clientX, clientY);
  if (!point) {
    clearLayerSelection();
    return;
  }

  const layers = selectableLayersAtPoint(point.capture, point.x, point.y);
  const layerIds = layers.map((layer) => layer.id);
  const toleranceX = (point.coordinate.width / point.bounds.width) * 5;
  const toleranceY = (point.coordinate.height / point.bounds.height) * 5;
  const samePoint =
    hitStack?.captureId === point.capture.captureId &&
    Math.abs(hitStack.x - point.x) <= toleranceX &&
    Math.abs(hitStack.y - point.y) <= toleranceY;
  const currentIndex = samePoint && selectedLayerId ? layerIds.indexOf(selectedLayerId) : -1;
  const index = layerIds.length > 0 ? (currentIndex + 1) % layerIds.length : -1;
  hitStack = layerIds.length
    ? { captureId: point.capture.captureId, x: point.x, y: point.y }
    : null;
  selectedLayerId = index >= 0 ? layerIds[index] : null;
  selectedCommentId = null;
  renderLayerSelection();
}

function updateLayerCursor(clientX: number, clientY: number) {
  const point = designPointAt(clientX, clientY);
  const candidates = point ? selectableLayersAtPoint(point.capture, point.x, point.y) : [];
  const selectedId = selectedLayerId;
  const hovered = selectedId
    ? candidates
        .filter((layer) =>
          layer.id !== selectedId
          && !layer.passThrough
          && hasVisibleLayerPaint(layer)
          && !isLayerAncestor(point!.capture, layer.id, selectedId),
        )
        .sort((left, right) => {
          const leftDistance = left.frame ? distanceToFrame(left.frame, point!.x, point!.y) : Infinity;
          const rightDistance = right.frame ? distanceToFrame(right.frame, point!.x, point!.y) : Infinity;
          return leftDistance - rightDistance || (left.depth - right.depth) || left.order - right.order;
        })[0] || null
    : null;
  hoveredLayerId = hovered?.id || null;
  const hasLayer = candidates.length > 0;
  artboardImage.classList.toggle("has-layer", hasLayer);
  renderLayerMeasurements();
}

function closeDeleteDialog() {
  pendingDeleteCaptureId = null;
  pendingDeleteDesigns = null;
  pendingPageRecapture = null;
  pendingClearCache = false;
  pendingClearAllLocalData = false;
  deleteConfirmTitle.textContent = "删除抓取记录";
  deleteConfirmButton.disabled = false;
  deleteCancelButton.disabled = false;
  deleteConfirmButton.textContent = "删除";
  deleteConfirmError.textContent = "";
  deleteConfirmError.classList.add("hidden");
  if (deleteConfirmDialog.open) deleteConfirmDialog.close();
}

function requestCaptureDeletion(capture: CaptureResult) {
  deleteConfirmTitle.textContent = "删除本地资源";
  const group = captureGroupDesigns(capture);
  if (group.length > 1) {
    const designIds = new Set(group.map((design) => design.id));
    pendingDeleteDesigns = {
      projectId: capture.projectId,
      designIds: [...designIds],
      title: historyCaptureTitle(capture),
      deleteCapture: true,
    };
    deleteConfirmMessage.textContent = `确定删除“${historyCaptureTitle(capture)}”及其 ${designIds.size} 个页面的全部本地资源吗？`;
  } else {
    pendingDeleteCaptureId = capture.captureId;
    deleteConfirmMessage.textContent = `确定删除“${capture.projectName}”及其全部本地资源吗？`;
  }
  deleteConfirmError.textContent = "";
  deleteConfirmError.classList.add("hidden");
  deleteConfirmDialog.showModal();
  deleteConfirmDialog.focus({ preventScroll: true });
}

function requestDesignDeletion(projectId: string, designId: string, title: string) {
  deleteConfirmTitle.textContent = "删除页面资源";
  pendingDeleteDesigns = { projectId, designIds: [designId], title, deleteCapture: false };
  deleteConfirmMessage.textContent = `确定删除页面“${title}”及其全部本地资源吗？`;
  deleteConfirmError.textContent = "";
  deleteConfirmError.classList.add("hidden");
  deleteConfirmDialog.showModal();
  deleteConfirmDialog.focus({ preventScroll: true });
}

function requestCurrentPageRecapture() {
  if (!selectedCapture) return;
  const design = currentDesign(selectedCapture);
  if (!design) return;
  const parentCapture = isSinglePageSource(selectedCapture.sourceUrl)
    ? findParentCaptureForPage(selectedCapture)
    : selectedCapture;
  pendingPageRecapture = {
    collectionUrl: parentCapture?.sourceUrl || selectedCapture.sourceUrl,
    designId: design.id,
    designName: design.name,
  };
  requestDesignDeletion(selectedCapture.projectId, design.id, design.name);
}

function clearPageState() {
  pendingDesignSelection = null;
  activeCurrentPageRefreshKey = null;
  replacementCaptureIds.clear();
  activeGroupDownloads.clear();
  activeDesignDownloads.clear();
  expandedPageGroups.clear();
  pageGroupStateKey = null;
  pageGroupCollapsed = false;
  pageFilterQuery = "";
  overviewZoom = 100;
  delete designOverview.dataset.group;
  captureAttempts = [];
  removeStoredValue(CAPTURE_ATTEMPTS_STORAGE_KEY);
  removeStoredValue(HISTORY_SCROLL_TOP_STORAGE_KEY);
  removeStoredValue(CANVAS_VIEWPORT_STORAGE_KEY);
  initialCanvasViewport = loadCanvasViewport(CANVAS_VIEWPORT_STORAGE_KEY);
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith("designbridge.canvas.viewport.v3:") || key.startsWith("designbridge.page-groups.v1:")) {
        removeStoredValue(key);
      }
    }
  } catch {
    // The WebView may disable local storage.
  }
}

function requestClearCache() {
  pendingClearCache = true;
  deleteConfirmTitle.textContent = "清除所有页面";
  deleteConfirmMessage.textContent = "确定清除所有页面及其全部本地资源吗？这会删除所有页面原图、切图、导出文件、图层数据和抓取记录，并重置画布位置、缩放和分组展开状态。";
  deleteConfirmError.textContent = "";
  deleteConfirmError.classList.add("hidden");
  deleteConfirmButton.textContent = "确认清除";
  deleteConfirmDialog.showModal();
  deleteConfirmDialog.focus({ preventScroll: true });
}

function requestClearAllLocalData() {
  pendingClearAllLocalData = true;
  deleteConfirmTitle.textContent = "清除所有本地数据";
  deleteConfirmMessage.textContent = "确定清除所有应用本地数据吗？这会删除抓取文件、图层和切图缓存、任务记录、历史记录以及 WebView 本地数据。此操作无法撤销。";
  deleteConfirmError.textContent = "";
  deleteConfirmError.classList.add("hidden");
  deleteConfirmButton.textContent = "确认清除全部数据";
  deleteConfirmDialog.showModal();
  deleteConfirmDialog.focus({ preventScroll: true });
}

async function confirmCaptureDeletion() {
  const capture = history.find((item) => item.captureId === pendingDeleteCaptureId);
  const designDeletion = pendingDeleteDesigns;
  const pageRecapture = pendingPageRecapture;
  const clearCache = pendingClearCache;
  const clearAllLocalData = pendingClearAllLocalData;
  if (!capture && !designDeletion && !clearCache && !clearAllLocalData) {
    closeDeleteDialog();
    return;
  }

  deleteConfirmButton.disabled = true;
  deleteCancelButton.disabled = true;
  deleteConfirmButton.textContent = "删除中…";
  try {
    if (clearCache) {
      await invoke("clear_all_saved_pages");
      history = [];
      clearPageState();
      closeDeleteDialog();
      renderEmptyCapture();
      setStatus("所有页面已清除", "success");
      return;
    }
    if (clearAllLocalData) {
      await invoke("clear_all_local_data");
      try { window.localStorage.clear(); } catch { /* unavailable */ }
      closeDeleteDialog();
      setStatus("所有本地数据已清除，正在重置应用", "success");
      window.setTimeout(() => window.location.reload(), 120);
      return;
    }
    const deletedSelected = designDeletion
      ? Boolean(currentDesign(selectedCapture)?.id && designDeletion.designIds.includes(currentDesign(selectedCapture)!.id))
      : selectedCapture?.captureId === capture!.captureId;
    if (designDeletion) {
      await invoke("delete_saved_designs", { request: designDeletion });
    } else {
      await invoke("delete_saved_capture", { captureId: capture!.captureId });
    }
    history = dedupeHistory(await invoke<CaptureResult[]>("list_saved_captures"));
    closeDeleteDialog();
    if (pageRecapture) {
      pendingDesignSelection = {
        id: pageRecapture.designId,
        name: pageRecapture.designName,
      };
      activeCurrentPageRefreshKey = captureSourceKey(pageRecapture.collectionUrl);
      setStatus("页面已删除，正在重新抓取", "working");
      void startCapture(pageRecapture.collectionUrl, { force: true, recordHistory: false });
      return;
    }
    const remainingGroup = designDeletion && designDeletion.designIds.length === 1
      ? history.find((item) =>
        item.projectId === designDeletion.projectId
        && !isSinglePageSource(item.sourceUrl)
        && captureGroupDesigns(item).length > 0,
      ) || null
      : null;
    if (remainingGroup) {
      renderCapture(remainingGroup);
    } else if (deletedSelected) {
      const next = historyEntries()[0];
      if (next?.capture) renderCapture(next.capture);
      else if (next?.attempt) renderCaptureAttempt(next.attempt);
      else renderEmptyCapture();
    } else {
      renderHistory();
    }
    setStatus(designDeletion ? "页面资源已删除" : "记录已删除", "success");
  } catch (error) {
    deleteConfirmButton.disabled = false;
    deleteConfirmButton.textContent = "重新删除";
    deleteConfirmError.textContent = `删除失败：${String(error)}`;
    deleteConfirmError.classList.remove("hidden");
  } finally {
    deleteCancelButton.disabled = false;
  }
}

type StartCaptureOptions = {
  force?: boolean;
  recordHistory?: boolean;
  historyUrl?: string;
};

function refreshSelectedDesign() {
  requestCurrentPageRecapture();
}

function refreshSelectedPageList() {
  if (!selectedCapture) return;
  const listCapture = findParentCaptureForPage(selectedCapture) || selectedCapture;
  activeCurrentPageRefreshKey = null;
  void startCapture(listCapture.sourceUrl, { force: true, recordHistory: false });
}

async function startCapture(sourceUrl: string, options: StartCaptureOptions = {}) {
  clearError();
  let parsed: URL;
  try {
    parsed = new URL(sourceUrl);
  } catch {
    showError("请输入完整的蓝湖链接");
    return;
  }

  if (parsed.protocol !== "https:" || !/(^|\.)lanhu(app)?\.com$/i.test(parsed.hostname)) {
    showError("当前仅支持 lanhuapp.com 的 HTTPS 链接");
    return;
  }

  const normalizedUrl = parsed.toString();
  if (options.recordHistory !== false) rememberLinkHistoryUrl(options.historyUrl || normalizedUrl);
  const key = captureSourceKey(normalizedUrl);
  if (activeCaptureKey && activeCaptureKey !== key) {
    renderHistory();
    scrollHistoryEntryIntoView(activeCaptureKey);
    setStatus("已有设计稿正在抓取", "working");
    return;
  }

  const existingCapture = history.find((capture) => captureSourceKey(capture.sourceUrl) === key);
  if (!options.force && existingCapture && (existingCapture.dataVersion ?? 0) >= CURRENT_CAPTURE_VERSION) {
    if (selectedCapture?.captureId !== existingCapture.captureId) renderCapture(existingCapture);
    else {
      setSelectedHistoryKey(key);
      renderHistory();
    }
    scrollHistoryEntryIntoView(key);
    setStatus("已定位到抓取记录", "success");
    progressPanel.classList.add("hidden");
    return;
  }
  if (existingCapture && !isSinglePageSource(normalizedUrl)) replacementCaptureIds.set(key, existingCapture.captureId);

  if (captureMethod === "browser") {
    try {
      const extensionStatus = await refreshBrowserExtensionStatus();
      if (!browserExtensionReady(extensionStatus)) {
        replacementCaptureIds.delete(key);
        setStatus("浏览器扩展未连接", "error");
        showError(browserExtensionUnavailableMessage(extensionStatus));
        return;
      }
    } catch (error) {
      replacementCaptureIds.delete(key);
      setStatus("无法检测浏览器扩展", "error");
      showError(String(error));
      return;
    }
  }

  const existingAttempt = captureAttempts.find((attempt) => attempt.key === key);
  if (existingAttempt?.status === "capturing") {
    renderCaptureAttempt(existingAttempt);
    scrollHistoryEntryIntoView(key);
    setStatus("设计稿正在抓取", "working");
    return;
  }

  const attempt: CaptureAttempt = existingAttempt || {
    key,
    sourceUrl: normalizedUrl,
    captureId: null,
    status: "capturing",
    message: captureMethod === "browser" ? "正在打开系统浏览器…" : "正在打开蓝湖窗口…",
    percent: 4,
    updatedAt: Date.now(),
  };
  attempt.sourceUrl = normalizedUrl;
  attempt.captureId = null;
  attempt.status = "capturing";
  attempt.message = options.force
    ? captureMethod === "browser" ? "正在通过浏览器扩展刷新设计稿…" : "正在强制刷新设计稿…"
    : existingCapture
      ? "正在更新旧版图层数据…"
      : captureMethod === "browser" ? "正在打开系统浏览器…" : "正在打开蓝湖窗口…";
  attempt.percent = 4;
  attempt.updatedAt = Date.now();
  if (!existingAttempt) captureAttempts.push(attempt);
  persistCaptureAttempts();
  activeCaptureKey = key;
  if (options.recordHistory === false && selectedCapture) {
    renderHistory();
    renderPageList(selectedCapture);
  } else if (existingCapture) renderCapture(existingCapture);
  else if (isSinglePageSource(normalizedUrl) && selectedCapture) {
    renderHistory();
    renderPageList(selectedCapture);
  } else renderCaptureAttempt(attempt);
  scrollHistoryEntryIntoView(key);

  setCapturing(true);
  setStatus(
    options.force
      ? "正在刷新设计稿"
      : existingCapture
        ? "正在更新图层数据"
        : captureMethod === "browser" ? "等待浏览器扩展" : "等待蓝湖授权",
    "working",
  );
  setProgress({ captureId: "", stage: "authorize", message: attempt.message, percent: 4 });

  try {
    const captureId = captureMethod === "browser"
      ? await invoke<string>("start_browser_extension_capture", {
          url: normalizedUrl,
          browser: browserExtensionBrowser.value,
        })
      : await invoke<string>("start_lanhu_capture", { url: normalizedUrl });
    if (attempt.status !== "capturing" || activeCaptureKey !== key) return;
    activeCaptureId = captureId;
    attempt.captureId = captureId;
    persistCaptureAttempts();
  } catch (error) {
    failCaptureAttempt(key, String(error));
    if (activeCaptureKey === key) {
      activeCaptureId = null;
      activeCaptureKey = null;
    }
    setCapturing(false);
    setStatus("抓取失败", "error");
    showError(String(error));
    progressPanel.classList.add("hidden");
  }
}

// Only the top input requests the project root. Internal captures retain their page selection.
function projectCaptureUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return input;
  }
  const queryIndex = url.hash.indexOf("?");
  const fragment = new URLSearchParams(queryIndex < 0 ? "" : url.hash.slice(queryIndex + 1));
  const projectId = fragment.get("project_id") || fragment.get("pid")
    || url.searchParams.get("project_id") || url.searchParams.get("pid");
  if (!projectId) return input;

  const teamId = fragment.get("tid") || fragment.get("team_id")
    || url.searchParams.get("tid") || url.searchParams.get("team_id");
  const params = new URLSearchParams();
  if (teamId) params.set("tid", teamId);
  params.set("pid", projectId);
  url.pathname = "/web/";
  url.search = "";
  url.hash = `/item/project/stage?${params}`;
  return url.toString();
}

captureForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const inputUrl = urlInput.value.trim();
  void startCapture(projectCaptureUrl(inputUrl), { historyUrl: inputUrl, force: true });
});

installPluginButton.addEventListener("click", () => void installCodexPlugin());
clearCacheButton.addEventListener("click", requestClearCache);
void listen("clear-all-local-data-requested", () => requestClearAllLocalData());
installBrowserExtensionButton.addEventListener("click", () => void installBrowserExtension());
captureMethodButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const method = button.dataset.captureMethod === "webview" ? "webview" : "browser";
    setCaptureMethod(method);
    clearError();
    if (method === "browser") reportBrowserExtensionStatus();
    else setStatus("将使用内置窗口抓取", "idle");
  });
});
browserExtensionBrowser.addEventListener("change", () => {
  storeValue(BROWSER_STORAGE_KEY, browserExtensionBrowser.value);
  if (captureMethod === "browser") reportBrowserExtensionStatus();
});
openBrowserExtensionManagerButton.addEventListener("click", () => void openBrowserExtensionManager());
openBrowserExtensionFolderButton.addEventListener("click", () => void openInstalledBrowserExtension());
copyBrowserExtensionPathButton.addEventListener("click", () => void copyBrowserExtensionPath());
browserExtensionDoneButton.addEventListener("click", () => {
  browserExtensionDialog.close();
  reportBrowserExtensionStatus();
});
browserExtensionDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  browserExtensionDialog.close();
});

cancelButton.addEventListener("click", async () => {
  if (!activeCaptureId || !activeCaptureKey) return;
  const captureId = activeCaptureId;
  const captureKey = activeCaptureKey;
  try {
    await invoke("cancel_lanhu_capture", { captureId });
  } finally {
    failCaptureAttempt(captureKey, "抓取已取消，可重试");
    activeCaptureId = null;
    activeCaptureKey = null;
    setCapturing(false);
    progressPanel.classList.add("hidden");
    setStatus("已取消");
  }
});

historyList.addEventListener("click", (event) => {
  const downloadTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-download-design-id]");
  if (downloadTarget) {
    const designId = downloadTarget.dataset.downloadDesignId;
    const designName = downloadTarget.dataset.downloadDesignName;
    const capture = history.find((item) => item.designs.some((design) =>
      design.id === designId && (!designName || design.name === designName),
    ));
    if (capture && designId) {
      const design = capture.designs.find((item) =>
        item.id === designId && (!designName || item.name === designName),
      );
      if (design && !isDesignDownloaded(design)) {
        startDesignDownload(capture, design);
      } else if (selectedCapture?.captureId !== capture.captureId) {
        renderCapture(capture);
        selectDesignPage(designId, designName);
      }
    }
    return;
  }
  const favoriteTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-favorite-design-id]");
  if (favoriteTarget) {
    const designId = favoriteTarget.dataset.favoriteDesignId;
    const designName = favoriteTarget.dataset.favoriteDesignName;
    const capture = history.find((item) => item.designs.some((design) =>
      design.id === designId && (!designName || design.name === designName),
    ));
    if (capture && designId) toggleDesignFavorite(capture, designId, designName);
    return;
  }
  const refreshTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-refresh-history-key]");
  if (refreshTarget) {
    const capture = history.find((item) => captureSourceKey(item.sourceUrl) === refreshTarget.dataset.refreshHistoryKey);
    if (capture) void startCapture(capture.sourceUrl, { force: true });
    return;
  }

  const designDeleteTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-delete-design-id]");
  if (designDeleteTarget) {
    const designId = designDeleteTarget.dataset.deleteDesignId;
    const projectId = designDeleteTarget.dataset.deleteDesignProject;
    const title = designDeleteTarget.dataset.deleteDesignTitle;
    if (designId && projectId && title) requestDesignDeletion(projectId, designId, title);
    return;
  }

  const deleteTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-delete-capture-id]");
  if (deleteTarget) {
    const capture = history.find((item) => item.captureId === deleteTarget.dataset.deleteCaptureId);
    if (capture) requestCaptureDeletion(capture);
    return;
  }

  const retryTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-retry-history-key]");
  if (retryTarget) {
    const attempt = captureAttempts.find((item) => item.key === retryTarget.dataset.retryHistoryKey);
    if (attempt) {
      urlInput.value = attempt.sourceUrl;
      void startCapture(attempt.sourceUrl);
    }
    return;
  }

  const childTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-history-design-id]");
  if (childTarget) {
    const designId = childTarget.dataset.historyDesignId;
    const designName = childTarget.dataset.historyDesignName;
    const group = history.find((item) =>
      Boolean(designId && captureGroupDesigns(item).some((design) =>
        design.id === designId && (!designName || design.name === designName),
      )),
    );
    if (group && designId) {
      selectedDesignId = designId;
      selectedDesignName = designName || null;
      if (selectedCapture?.captureId !== group.captureId) renderCapture(group);
      selectDesignPage(designId, designName);
    }
    return;
  }

  const target = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-select-history-key]");
  if (!target) return;
  const key = target.dataset.selectHistoryKey;
  const capture = history.find((item) => captureSourceKey(item.sourceUrl) === key);
  const attempt = captureAttempts.find((item) => item.key === key);
  if (capture) {
    renderCapture(capture);
  }
  else if (attempt) renderCaptureAttempt(attempt);
});

historyList.addEventListener(
  "scroll",
  () => storeValue(HISTORY_SCROLL_TOP_STORAGE_KEY, String(historyList.scrollTop)),
  { passive: true },
);

sidebarResizeHandle.addEventListener("pointerdown", (event) => {
  if (sidebarCollapsed || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  sidebarResizeState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    width: sidebarWidth,
  };
  sidebarResizeHandle.setPointerCapture(event.pointerId);
  document.body.classList.add("is-resizing-sidebar");
});

window.addEventListener("pointermove", (event) => {
  if (!sidebarResizeState || sidebarResizeState.pointerId !== event.pointerId) return;
  applySidebarWidth(sidebarResizeState.width + event.clientX - sidebarResizeState.startX);
});

function finishSidebarResize(event: PointerEvent) {
  if (!sidebarResizeState || sidebarResizeState.pointerId !== event.pointerId) return;
  sidebarResizeState = null;
  if (sidebarResizeHandle.hasPointerCapture(event.pointerId)) {
    sidebarResizeHandle.releasePointerCapture(event.pointerId);
  }
  document.body.classList.remove("is-resizing-sidebar");
  applySidebarWidth(sidebarWidth, true);
}

window.addEventListener("pointerup", finishSidebarResize);
window.addEventListener("pointercancel", finishSidebarResize);
sidebarResizeHandle.addEventListener("lostpointercapture", finishSidebarResize);
sidebarResizeHandle.addEventListener("keydown", (event) => {
  let nextWidth = sidebarWidth;
  if (event.key === "ArrowLeft") nextWidth -= 16;
  else if (event.key === "ArrowRight") nextWidth += 16;
  else if (event.key === "Home") nextWidth = MIN_SIDEBAR_WIDTH;
  else if (event.key === "End") nextWidth = MAX_SIDEBAR_WIDTH;
  else return;
  event.preventDefault();
  applySidebarWidth(nextWidth, true);
});

deleteCancelButton.addEventListener("click", closeDeleteDialog);
deleteConfirmButton.addEventListener("click", () => void confirmCaptureDeletion());
deleteConfirmDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (!deleteConfirmButton.disabled) closeDeleteDialog();
});

const zoomPicker = document.querySelector<HTMLElement>(".zoom-picker")!;
const zoomPresets = document.querySelector<HTMLElement>("#zoom-presets")!;
const zoomPresetButtons = [400, 200, 150, 100, 50, 25].map((percent) => {
  const button = document.createElement("button");
  button.type = "button";
  button.value = String(percent);
  button.textContent = `${percent}%`;
  button.addEventListener("click", () => {
    setCanvasZoom(percent);
    showZoomPresets(false);
  });
  zoomPresets.append(button);
  return button;
});

function showZoomPresets(open: boolean) {
  zoomPresets.classList.toggle("hidden", !open);
  zoomInput.setAttribute("aria-expanded", String(open));
}

zoomPicker.addEventListener("mouseenter", () => showZoomPresets(true));
zoomPicker.addEventListener("mouseleave", () => showZoomPresets(false));
zoomInput.addEventListener("focus", () => showZoomPresets(true));
zoomPicker.addEventListener("focusout", (event) => {
  if (!zoomPicker.matches(":hover") && !zoomPicker.contains(event.relatedTarget as Node | null)) {
    showZoomPresets(false);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !zoomPresets.classList.contains("hidden")) showZoomPresets(false);
});

zoomOutButton.addEventListener("click", () => setCanvasZoom(activeZoom() - CANVAS_ZOOM_STEP));
zoomInButton.addEventListener("click", () => setCanvasZoom(activeZoom() + CANVAS_ZOOM_STEP));
zoomInput.addEventListener("change", () => setCanvasZoom(Number(zoomInput.value)));
zoomInput.addEventListener("blur", () => {
  zoomInput.value = numberValue(activeZoom());
});

artboardScroll.addEventListener(
  "wheel",
  (event) => {
    const overview = !designOverview.classList.contains("hidden");
    if (!overview && !activeViewportKey) return;
    const zoom = event.ctrlKey || (overview && event.metaKey);
    if (overview && !zoom) return;
    event.preventDefault();
    if (zoom) {
      const factor = Math.exp(-event.deltaY * 0.006);
      setCanvasZoom(activeZoom() * factor, { x: event.clientX, y: event.clientY });
      return;
    }
    canvasPanX -= event.deltaX;
    canvasPanY -= event.deltaY;
    applyCanvasPan();
    persistCanvasViewport();
  },
  { passive: false },
);

function closeColorFormats() {
  const toggle = layerDetails.querySelector<HTMLButtonElement>('.text-color-toggle[aria-expanded="true"]');
  if (!toggle) return;
  toggle.setAttribute("aria-expanded", "false");
  toggle.nextElementSibling?.classList.add("hidden");
  return toggle;
}

document.addEventListener("pointerdown", (event) => {
  if (!(event.target as Element).closest(".text-color-toggle, .color-format-menu")) closeColorFormats();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeColorFormats()?.focus();
});

layerDetails.addEventListener("click", (event) => {
  const downloadToggle = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-toggle-all-slices-download]");
  if (downloadToggle) {
    const downloadPanel = downloadToggle.closest<HTMLElement>(".all-slices-download");
    const downloadBody = downloadPanel?.querySelector<HTMLElement>(".all-slices-download-body");
    if (!downloadBody) return;
    const expanded = downloadToggle.getAttribute("aria-expanded") === "true";
    downloadToggle.setAttribute("aria-expanded", String(!expanded));
    downloadBody.classList.toggle("hidden", expanded);
    return;
  }
  const allSliceTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-all-slice-index]");
  if (allSliceTarget && selectedCapture) {
    const index = Number(allSliceTarget.dataset.allSliceIndex);
    const layer = sliceLayers(selectedCapture)[index];
    if (layer) {
      showingAllSlices = false;
      selectedLayerId = layer.id;
      selectedCommentId = null;
      renderLayerSelection();
    }
    return;
  }
  const colorToggle = (event.target as HTMLElement).closest<HTMLButtonElement>(".text-color-toggle");
  if (colorToggle) {
    clearCopyFeedback?.();
    if (closeColorFormats() === colorToggle) return;
    const menu = colorToggle.nextElementSibling as HTMLElement;
    colorToggle.setAttribute("aria-expanded", "true");
    menu.classList.remove("hidden", "opens-up");
    const panel = inspectorDetails.getBoundingClientRect();
    const toggle = colorToggle.getBoundingClientRect();
    const above = toggle.top - panel.top;
    const below = panel.bottom - toggle.bottom;
    const opensUp = below < menu.scrollHeight + 10 && above > below;
    menu.classList.toggle("opens-up", opensUp);
    menu.style.maxHeight = `${Math.max(40, (opensUp ? above : below) - 10)}px`;
    return;
  }
  const formatTarget = (event.target as HTMLElement).closest<HTMLButtonElement>(".color-format-menu button");
  if (formatTarget) {
    const row = formatTarget.closest<HTMLElement>(".text-color-row");
    const display = row?.querySelector<HTMLElement>(".text-color-display");
    const label = row?.querySelector("small");
    const opacity = row?.querySelector<HTMLElement>(".text-color-opacity");
    const format = formatTarget.dataset.colorFormat;
    if (row && display && label && opacity && format) {
      clearCopyFeedback?.();
      const value = format === "RGBA" || format === "HSLA"
        ? `${format.toLowerCase()}(${formatTarget.value})`
        : formatTarget.value;
      display.textContent = value;
      display.dataset.copyColor = value;
      label.textContent = format;
      opacity.hidden = format !== "HEX";
      for (const option of row.querySelectorAll("[data-color-format]")) {
        option.setAttribute("aria-pressed", String(option === formatTarget));
      }
    }
    closeColorFormats();
    return;
  }
  const colorTarget = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-copy-color]");
  if (colorTarget && !colorTarget.closest(".color-format-menu")) {
    void copyStyleColor(colorTarget.dataset.copyColor || "", colorTarget);
    return;
  }
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-preview-slice-index]");
  if (!target) return;
  const index = Number(target.dataset.previewSliceIndex);
  if (Number.isInteger(index)) showPreview(`slice-${index}`);
});

layerDetails.addEventListener("change", (event) => {
  const scale = (event.target as HTMLInputElement).closest<HTMLInputElement>("input[data-all-slices-scale]");
  if (scale) {
    persistAllSlicesScales();
    return;
  }
  const platform = (event.target as HTMLSelectElement).closest<HTMLSelectElement>("[data-all-slices-platform]");
  if (platform) {
    updateAllSlicesPlatformLabels(platform.value);
    persistAllSlicesScales();
  }
});

commentMarkers.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});

commentMarkers.addEventListener("click", (event) => {
  const marker = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-comment-id]");
  if (!marker || !selectedCapture) return;
  const design = currentDesign(selectedCapture);
  const comment = designComments(design).find((item) => item.id === marker.dataset.commentId);
  if (!comment) return;
  selectedLayerId = null;
  selectedCommentId = comment.id;
  hitStack = null;
  renderLayerSelection();
});

artboardImage.addEventListener("load", () => {
  if (!selectedCapture) return;
  const design = currentDesign(selectedCapture);
  if (!design || activeViewportKey !== pageViewportKey(selectedCapture, design)) return;
  if (design.width == null || design.height == null) {
    design.width = artboardImage.naturalWidth;
    design.height = artboardImage.naturalHeight;
  }
  if (!design.coordinateSpace) {
    design.coordinateSpace = {
      platform: "android",
      width: artboardImage.naturalWidth / 2,
      height: artboardImage.naturalHeight / 2,
      unit: "dp",
    };
    applyCanvasZoom();
    if (!canvasPositionInitialized) centerCanvas();
    updatePlatformPicker(selectedCapture);
  }
  renderSliceOutlines(selectedCapture);
  renderCommentMarkers(selectedCapture);
});

artboardImage.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  panState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    panX: canvasPanX,
    panY: canvasPanY,
    moved: false,
  };
  artboardImage.setPointerCapture(event.pointerId);
});

artboardImage.addEventListener("pointermove", (event) => {
  if (!panState || panState.pointerId !== event.pointerId) {
    updateLayerCursor(event.clientX, event.clientY);
    return;
  }

  const deltaX = event.clientX - panState.startX;
  const deltaY = event.clientY - panState.startY;
  if (!panState.moved && Math.hypot(deltaX, deltaY) < 3) {
    updateLayerCursor(event.clientX, event.clientY);
    return;
  }

  panState.moved = true;
  artboardImage.classList.add("is-panning");
  canvasPanX = panState.panX + deltaX;
  canvasPanY = panState.panY + deltaY;
  applyCanvasPan();
});

function finishArtboardPointer(event: PointerEvent, cancelled = false) {
  if (!panState || panState.pointerId !== event.pointerId) return;
  const moved = panState.moved;
  panState = null;
  artboardImage.classList.remove("is-panning");
  if (artboardImage.hasPointerCapture(event.pointerId)) {
    artboardImage.releasePointerCapture(event.pointerId);
  }
  if (!cancelled && !moved) selectLayerAt(event.clientX, event.clientY);
  if (moved && !cancelled) persistCanvasViewport();
  updateLayerCursor(event.clientX, event.clientY);
}

artboardImage.addEventListener("pointerup", (event) => finishArtboardPointer(event));
artboardImage.addEventListener("pointercancel", (event) => finishArtboardPointer(event, true));
artboardImage.addEventListener("pointerleave", () => {
  if (!panState) {
    artboardImage.classList.remove("has-layer");
    hoveredLayerId = null;
    renderLayerMeasurements();
  }
});

document.addEventListener("pointerdown", (event) => {
  const target = event.target as Node;
  if (
    artboardImage.contains(target) ||
    commentMarkers.contains(target) ||
    commentPopover.contains(target) ||
    inspectorDetails.contains(target) ||
    mcpLinkRoot.contains(target)
  ) return;
  clearLayerSelection();
});

window.addEventListener("resize", () => {
  applySidebarWidth(sidebarWidth);
  scheduleInspectorFit();
  positionCommentPopover();
});
window.addEventListener("scroll", scheduleInspectorFit, { passive: true });

async function initialize() {
  await listen<BrowserExtensionHeartbeat>("browser-extension-heartbeat", ({ payload }) => {
    if (payload.browser !== browserExtensionBrowser.value) return;
    void refreshBrowserExtensionStatus().catch((error) => {
      console.warn("浏览器插件心跳状态更新失败", error);
    });
  });

  await listen<BrowserCaptureRequested>("browser-capture-requested", ({ payload }) => {
    beginBrowserCapture(payload);
  });

  await listen<CaptureProgress>("capture-progress", ({ payload }) => {
    if (activeCaptureId && payload.captureId !== activeCaptureId) return;
    const attempt = updateAttemptProgress(payload);
    const isSelectedSliceDownload =
      payload.stage === "slices" && selectedCapture?.captureId === payload.captureId;
    if (!attempt && !isSelectedSliceDownload) return;
    setProgress(payload);
    if (payload.stage !== "complete") {
      const status = payload.stage === "parse"
          ? "正在解析图层"
          : payload.stage === "slices"
            ? "正在下载切图"
          : "正在读取蓝湖数据";
      setStatus(status, "working");
    }
  });

  await listen<CaptureFailure>("capture-failed", ({ payload }) => {
    if (activeCaptureId && payload.captureId !== activeCaptureId) return;
    showPermissionDialog(payload.message);
    const attempt = captureAttempts.find(
      (item) => item.captureId === payload.captureId || item.key === activeCaptureKey,
    );
    if (!attempt) return;
    failCaptureAttempt(attempt.key, payload.message);
    activeCaptureId = null;
    activeCaptureKey = null;
    pendingDesignSelection = null;
    setCapturing(false);
    setStatus("抓取失败", "error");
    showError(payload.message);
    progressPanel.classList.add("hidden");
  });

  await listen<CaptureResult>("capture-complete", ({ payload }) => {
    if (activeCaptureId && payload.captureId !== activeCaptureId) return;
    const key = captureSourceKey(payload.sourceUrl);
    const replacedCaptureId = replacementCaptureIds.get(key);
    const replacedCapture = replacedCaptureId
      ? history.find((capture) => capture.captureId === replacedCaptureId) || null
      : null;
    replacementCaptureIds.delete(key);
    captureAttempts = captureAttempts.filter((attempt) => attempt.key !== key);
    persistCaptureAttempts();
    activeCaptureId = null;
    activeCaptureKey = null;
    setCapturing(false);
    const complete = slicesComplete(payload);
    setStatus(complete ? "抓取完成" : "切图后台下载中", complete ? "success" : "working");
    if (complete) {
      progressPanel.classList.add("hidden");
    } else {
      setProgress({
        captureId: payload.captureId,
        stage: "slices",
        message: `正在下载切图 0/${sliceTotal(payload)}`,
        percent: 0,
      });
    }
    const singlePage = isSinglePageSource(payload.sourceUrl);
    const parentCapture = singlePage ? findParentCaptureForPage(payload) : null;
    let staleCaptureIds: string[] = [];
    if (parentCapture && payload.designs.length === 1) {
      const incoming = payload.designs[0];
      const mergedParent = mergePageIntoCapture(parentCapture, payload);
      history = dedupeHistory([
        mergedParent,
        payload,
        ...history.filter((item) => item.captureId !== payload.captureId && item.captureId !== parentCapture.captureId),
      ]);
      const pending = pendingDesignSelection;
      const shouldSelectIncoming = Boolean(
        (pending && pending.id === incoming.id && pending.name === incoming.name)
        || (selectedCapture?.captureId === parentCapture.captureId
          && selectedDesignId === incoming.id
          && selectedDesignName === incoming.name),
      );
      pendingDesignSelection = null;
      renderCapture(mergedParent);
      if (shouldSelectIncoming) {
        selectDesignPage(incoming.id, incoming.name);
      }
    } else {
      const pending = pendingDesignSelection;
      pendingDesignSelection = null;
      const previousCapture = replacedCapture
        || history.find((item) => captureSourceKey(item.sourceUrl) === key)
        || null;
      const mergedPayload = previousCapture ? mergeCaptureData(previousCapture, payload) : payload;
      history = dedupeHistory([mergedPayload, ...history.filter((item) => captureSourceKey(item.sourceUrl) !== key)]);
      staleCaptureIds = prunePagesRemovedByListRefresh(previousCapture, payload);
      renderCapture(mergedPayload);
      if (pending && mergedPayload.designs.some((design) => design.id === pending.id && design.name === pending.name)) {
        selectDesignPage(pending.id, pending.name);
      }
    }
    scrollHistoryEntryIntoView(key);
    const obsoleteCaptureIds = new Set(staleCaptureIds);
    if (replacedCaptureId && replacedCaptureId !== payload.captureId) {
      obsoleteCaptureIds.add(replacedCaptureId);
    }
    for (const captureId of obsoleteCaptureIds) {
      void invoke("delete_saved_capture", { captureId }).catch((error) => {
        console.warn("过期抓取记录清理失败", error);
      });
    }
  });

  await listen<CaptureResult>("capture-updated", ({ payload }) => {
    if (!history.length && !activeCaptureKey) return;
    const mergedParent = updateSinglePageSlices(payload);
    if (mergedParent) {
      if (activeViewportKey && selectedCapture?.captureId === mergedParent.captureId) {
        selectedCapture = mergedParent;
        renderResultMeta(mergedParent);
        renderSliceOutlines(mergedParent);
        renderCommentMarkers(mergedParent);
        renderLayerSelection();
      }
      renderHistory();
    } else {
      updateCapturedSlices(payload);
    }
    const isVisibleCapture =
      (selectedCapture?.captureId === payload.captureId || selectedCapture?.captureId === mergedParent?.captureId) &&
      (!activeCaptureId || activeCaptureId === payload.captureId || activeCaptureId === mergedParent?.captureId);
    if (!isVisibleCapture) return;
    const pageSlicesComplete = payload.designs.some((design) => design.slicesComplete)
      || payload.slicesComplete;
    if (!pageSlicesComplete) return;
    progressPanel.classList.add("hidden");
    const tone = payload.sliceFailedCount ? "error" : "success";
    setStatus(payload.sliceFailedCount ? "部分切图失败" : "切图下载完成", tone);
  });

  const rememberedAttempt = captureAttempts.find((attempt) => attempt.key === selectedHistoryKey);
  if (rememberedAttempt) renderCaptureAttempt(rememberedAttempt);
  else renderHistory();

  try {
    await refreshBrowserExtensionStatus();
  } catch (error) {
    console.warn("浏览器插件状态检测失败", error);
    renderBrowserExtensionStatus(null);
  }

  await refreshCodexMcpStatus();

  window.setInterval(reconcileGroupDownloadStatus, 3000);
  window.addEventListener("focus", reconcileGroupDownloadStatus);
  window.setInterval(() => {
    if (captureMethod !== "browser") return;
    void refreshBrowserExtensionStatus().catch((error) => {
      console.warn("浏览器插件实时状态检测失败", error);
      renderBrowserExtensionStatus(null);
    });
  }, 3000);

  try {
    history = dedupeHistory(await invoke<CaptureResult[]>("list_saved_captures"));
    const successfulKeys = new Set(history.map((capture) => captureSourceKey(capture.sourceUrl)));
    captureAttempts = captureAttempts.filter((attempt) => !successfulKeys.has(attempt.key));
    persistCaptureAttempts();

    const entries = historyEntries();
    const remembered = entries.find((entry) => entry.key === selectedHistoryKey) || entries[0];
    if (remembered?.capture) renderCapture(remembered.capture);
    else if (remembered?.attempt) renderCaptureAttempt(remembered.attempt);
    else renderEmptyCapture();

  } catch (error) {
    showError(`无法读取抓取历史：${String(error)}`);
  } finally {
    const savedScrollTop = storedNumber(HISTORY_SCROLL_TOP_STORAGE_KEY, 0);
    window.requestAnimationFrame(() => {
      historyList.scrollTop = savedScrollTop;
    });
  }

  void checkForUpdates();
}

void initialize();
