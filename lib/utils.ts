import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import imageSize from "image-size";
import { validate as uuidValidate, version as uuidVersion } from "uuid";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const subdomainRegex = /^(?!.*\.)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export const reservedSubdomains = [
  "api",
  "feedback",
  "new",
  "auth",
  "public",
  "static",
  "get-started",
];

export const convertToSubdomain = (text: string) => {
  return text
    .toLowerCase()
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/[^\w.-]+/g, "") // Remove non-alphanumeric characters (except hyphens and periods initially)
    .replace(/\.+/g, "") // Remove all periods
    .replace(/--+/g, "-") // Replace multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, "") // Remove leading/trailing hyphens
    .slice(0, 63); // Truncate to the maximum subdomain length (63 characters)
};

export function capitalizeFirstLetter(val: string) {
  return String(val).charAt(0).toUpperCase() + String(val).slice(1);
}

export function isUuidV4(uuid: string) {
  return uuidValidate(uuid) && uuidVersion(uuid) === 4;
}

const getUrlObject = (urlString?: string | null) => {
  if (urlString && urlString.length > 0) {
    return new URL(urlString);
  }

  if (typeof window !== "undefined") {
    return window.location;
  }

  return null;
};

export const getIsSubdirOrg = (urlString?: string | null) => {
  const url = getUrlObject(urlString);

  if (!url) return false;

  return getIsSelfHosted() || url.hostname === "localhost" || url.hostname.endsWith(".vercel.app") || url.hostname.endsWith(".workers.dev");
};

export const getSubdomain = (urlString?: string | null) => {
  const url = getUrlObject(urlString);

  if (!url) return null;

  const { hostname, pathname } = url;

  const isSubdirOrg = getIsSubdirOrg(urlString);

  if (isSubdirOrg) {
    const segments = pathname.split("/").filter(Boolean);
    return segments.length > 0 && !["get-started","api","auth"].includes(segments[0]) ? segments[0] : "";
  }

  const parts = hostname.split(".");

  return parts.length > 2 ? parts[0] : null;
};

export const getMaindomain = (urlString?: string) => {
  const url = getUrlObject(urlString);

  if (!url) return null;

  const { hostname, host } = url;

  const isSubdirOrg = getIsSubdirOrg(urlString);

  if (isSubdirOrg) return host;

  const parts = hostname.split(".");

  return parts.length > 1 ? parts.slice(-2).join(".") : hostname;
};

export const getPlatformUrl = (urlString?: string) => {
  const url = getUrlObject(urlString);

  if (!url) return null;

  const { pathname, protocol, hostname, host } = url;

  const isSubdirOrg = getIsSubdirOrg(urlString);

  if (!isSubdirOrg) return `${protocol}//${hostname}`;

  const parts = pathname.split("/");

  const orgName = parts?.[1];

  return `${protocol}//${host}${orgName ? `/${orgName}` : ""}`;
};

export const getVercelUrl = () => {
  if (process?.env?.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  } else if (process?.env?.NEXT_PUBLIC_VERCEL_URL) {
    return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
  }

  return null;
};

export const navigateToSubdomain = ({ subdomain }: { subdomain: string }) => {
  if (subdomain) {
    const { protocol } = window.location;
    const isSubdirOrg = getIsSubdirOrg();
    const maindomain = getMaindomain();
    const url = isSubdirOrg
      ? `${protocol}//${maindomain}/${subdomain}`
      : `${protocol}//${subdomain}.${maindomain}`;
    window.location.href = url;
  }
};

export const getIsSelfHosted = (
  context: "server" | "client" | "all" = "all",
) => {
  if (context === "server") {
    return process?.env?.SELF_HOSTED === "true";
  }

  if (context === "client") {
    return process?.env?.NEXT_PUBLIC_SELF_HOSTED === "true";
  }

  if (context === "all") {
    return !!(
      process?.env?.SELF_HOSTED === "true" ||
      process?.env?.NEXT_PUBLIC_SELF_HOSTED === "true"
    );
  }

  return false;
};

function getImageInfoFromDataUrl(dataUrl: string) {
  if (!dataUrl || !dataUrl.startsWith("data:")) {
    return { contentType: null, extension: null };
  }

  const mimeMatch = dataUrl.match(/^data:(.+?)[;,]/);

  if (!mimeMatch || mimeMatch.length < 2) {
    return { contentType: null, extension: null };
  }

  const contentType = mimeMatch[1];
  const extension =
    {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/gif": "gif",
      "image/svg+xml": "svg",
      "image/webp": "webp",
      "image/bmp": "bmp",
      "image/tiff": "tif",
      "image/x-icon": "ico",
      "image/avif": "avif",
    }[contentType] || null;

  return { contentType, extension };
}

function base64ToBlob({
  base64,
  contentType = "",
}: {
  base64: string;
  contentType: string;
}): Blob {
  const base64Clean = base64.replace(/^data:image\/[^;]+;base64,/, "");
  const byteCharacters = atob(base64Clean);
  const byteNumbers = new Array(byteCharacters.length);

  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }

  const byteArray = new Uint8Array(byteNumbers);

  return new Blob([byteArray], { type: contentType });
}

export const uploadImage = async (base64: string) => {
  const {contentType}=getImageInfoFromDataUrl(base64);
  if (!contentType || !["image/jpeg","image/png","image/gif","image/webp"].includes(contentType)) {
    throw new Error("Unsupported image format");
  }
  if (base64.length>Math.ceil(5*1024*1024/3)*4+128) throw new Error("Image too large");
  const blob=base64ToBlob({base64,contentType});
  if(blob.size>5*1024*1024) throw new Error("Image too large");
  const origin=typeof window!=="undefined" ? window.location.origin : process.env.APP_ORIGIN;
  if(!origin) throw new Error("Missing application origin");
  const response=await fetch(new URL("/api/images",origin),{
    method:"POST",headers:{"Content-Type":contentType,...(typeof window==="undefined"?{Origin:origin}:{})},body:blob
  });
  if(!response.ok) throw new Error("Image upload failed ("+response.status+")");
  const result=await response.json() as {publicUrl:string};
  return {publicUrl:result.publicUrl};
};

export const processImagesInHTML = async (html: string) => {
  const base64Regex = /<img.*?src="(data:image\/(.*?);base64,([^"]*))"[^>]*>/g;
  let modifiedHTML = html;
  const matches = Array.from(html.matchAll(base64Regex));

  const processingPromises = matches.map(async (match) => {
    const fullMatch = match[0];
    const dataUrl = match[1];
    // const imageExtension = match[2]
    const rawBase64 = match[3];

    try {
      const { publicUrl } = await uploadImage(dataUrl);
      const imageBuffer = Uint8Array.from(atob(rawBase64), c => c.charCodeAt(0));
      const { width, height } = imageSize(imageBuffer);

      return {
        original: fullMatch,
        replacement: `<img src="${publicUrl}" alt="Uploaded Image" width="${width}" height="${height}">`,
      };
    } catch (error) {
      console.error(
        "Error processing image:",
        error,
        "Original match:",
        fullMatch,
      );

      return { original: fullMatch, replacement: fullMatch };
    }
  });

  const results = await Promise.all(processingPromises);

  results.forEach((result) => {
    if (result) {
      modifiedHTML = modifiedHTML.replace(result.original, result.replacement);
    }
  });

  return modifiedHTML;
};

