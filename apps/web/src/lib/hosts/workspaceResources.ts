import {
  PROVIDER_SEND_TURN_MAX_FILE_BYTES,
  PROVIDER_SEND_TURN_MAX_IMAGE_BYTES,
  SERVER_VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES,
} from "@synara/contracts";

export type ExecutionResource =
  | { readonly kind: "attachment"; readonly attachmentId: string }
  | {
      readonly kind: "attachment-upload";
      readonly threadId: string;
      readonly type: "image" | "file";
      readonly name: string;
      readonly mimeType: string;
    }
  | { readonly kind: "attachment-cancel" }
  | {
      readonly kind: "workspace-preview";
      readonly cwd?: string | undefined;
      readonly path: string;
      readonly revision?: string | undefined;
      readonly grant?: string | undefined;
      readonly download?: boolean | undefined;
    }
  | { readonly kind: "thread-export"; readonly threadId: string }
  | { readonly kind: "project-favicon"; readonly cwd: string }
  | { readonly kind: "site-favicon"; readonly domain: string }
  | { readonly kind: "editor-icon"; readonly editorId: string }
  | {
      readonly kind: "voice-upload";
      readonly provider: string;
      readonly providerInstanceId?: string | undefined;
      readonly cwd: string;
      readonly threadId?: string | undefined;
      readonly mimeType: string;
      readonly sampleRateHz: number;
      readonly durationMs: number;
    };

export interface WorkspaceResourceRequest {
  readonly body?: Blob | Uint8Array<ArrayBuffer> | string;
  readonly signal?: AbortSignal;
}

export type WorkspaceResourceRequester = (
  resource: ExecutionResource,
  request?: WorkspaceResourceRequest,
) => Promise<Response>;

/** Only this manifest selects a server route; callers never supply a URL. */
export function executionResourceRoute(resource: ExecutionResource): {
  path: string;
  method: "GET" | "POST";
  maxBodyBytes: number;
} {
  let path: string;
  let params: Record<string, string> = {};
  let maxBodyBytes = 0;
  switch (resource.kind) {
    case "attachment":
      path = `/attachments/${encodeURIComponent(resource.attachmentId)}`;
      break;
    case "attachment-upload":
      path = "/api/attachments/upload";
      params = {
        threadId: resource.threadId,
        type: resource.type,
        name: resource.name,
        mimeType: resource.mimeType,
      };
      maxBodyBytes =
        resource.type === "image"
          ? PROVIDER_SEND_TURN_MAX_IMAGE_BYTES
          : PROVIDER_SEND_TURN_MAX_FILE_BYTES;
      break;
    case "attachment-cancel":
      path = "/api/attachments/cancel";
      maxBodyBytes = 4096;
      break;
    case "workspace-preview":
      path = "/api/local-image";
      params = {
        path: resource.path,
        ...(resource.cwd ? { cwd: resource.cwd } : {}),
        ...(resource.grant ? { grant: resource.grant } : {}),
        ...(resource.revision ? { v: resource.revision } : {}),
        ...(resource.download ? { download: "1" } : {}),
      };
      break;
    case "thread-export":
      path = "/api/thread-export";
      params = { threadId: resource.threadId };
      break;
    case "project-favicon":
      path = "/api/project-favicon";
      params = { cwd: resource.cwd, fallback: "none" };
      break;
    case "site-favicon":
      path = "/api/site-favicon";
      params = { domain: resource.domain };
      break;
    case "editor-icon":
      path = "/api/editor-icon";
      params = { id: resource.editorId };
      break;
    case "voice-upload":
      path = "/api/voice/transcribe";
      params = {
        provider: resource.provider,
        ...(resource.providerInstanceId ? { providerInstanceId: resource.providerInstanceId } : {}),
        cwd: resource.cwd,
        mimeType: resource.mimeType,
        sampleRateHz: String(resource.sampleRateHz),
        durationMs: String(resource.durationMs),
        ...(resource.threadId ? { threadId: resource.threadId } : {}),
      };
      maxBodyBytes = SERVER_VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES;
      break;
  }
  const query = new URLSearchParams(params).toString();
  return {
    path: `${path}${query ? `?${query}` : ""}`,
    method: maxBodyBytes ? "POST" : "GET",
    maxBodyBytes,
  };
}

function bodySize(body: NonNullable<WorkspaceResourceRequest["body"]>): number {
  if (typeof body === "string") return new TextEncoder().encode(body).byteLength;
  if (ArrayBuffer.isView(body)) return body.byteLength;
  if (body instanceof Blob) return body.size;
  throw new Error("Unsupported resource request body.");
}

/** The resource manifest, never a caller URL or header, determines the HTTP operation. */
export function workspaceResourceRequestInit(
  resource: ExecutionResource,
  request: WorkspaceResourceRequest = {},
): RequestInit {
  const route = executionResourceRoute(resource);
  const { body, signal } = request;
  if (route.method === "GET" && body !== undefined)
    throw new Error("This resource does not accept an upload.");
  if (route.method === "POST" && (body === undefined || bodySize(body) > route.maxBodyBytes))
    throw new Error("Resource request body exceeds its permitted size.");
  const contentType =
    resource.kind === "attachment-cancel"
      ? "application/json"
      : resource.kind === "attachment-upload" || resource.kind === "voice-upload"
        ? resource.mimeType
        : undefined;
  return {
    method: route.method,
    credentials: "include",
    ...(contentType ? { headers: { "Content-Type": contentType } } : {}),
    ...(body !== undefined ? { body } : {}),
    ...(signal ? { signal } : {}),
  };
}
