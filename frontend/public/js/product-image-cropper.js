
"use strict";

window.ProductImageCropper = (() => {
    const MAX_FILE_SIZE = 5 * 1024 * 1024;
    const OUTPUT_SIZE = 800;

    // Store the original image fingerprint against its cropped File.
const sourceIds = new WeakMap();

// Generate a SHA-256 fingerprint from the original file content.
async function createFingerprint(file) {
    const fileBuffer = await file.arrayBuffer();

    const hashBuffer = await crypto.subtle.digest(
        "SHA-256",
        fileBuffer
    );

    return Array.from(new Uint8Array(hashBuffer))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

    const ALLOWED_TYPES = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    function getExtension(type) {
        if (type === "image/png") return ".png";
        if (type === "image/webp") return ".webp";
        return ".jpg";
    }

    function openCropper(file) {
        return new Promise((resolve, reject) => {
            const objectURL = URL.createObjectURL(file);

            const overlay = document.createElement("div");
            overlay.className = "image-crop-overlay";

            overlay.innerHTML = `
                <div class="image-crop-dialog"
                     role="dialog"
                     aria-modal="true">

                    <div class="image-crop-header">
                        <div>
                            <h3>Crop Product Image</h3>
                            <p>Adjust the image inside the square.</p>
                        </div>

                        <button type="button"
                                class="image-crop-close"
                                data-action="cancel">
                            ×
                        </button>
                    </div>

                    <div class="image-crop-stage">
                        <img class="image-crop-source"
                             alt="Image to crop">
                    </div>

                    <div class="image-crop-controls">
                        <button type="button"
                                class="btn btn-outline-secondary btn-sm"
                                data-action="zoom-out">
                            − Zoom
                        </button>

                        <button type="button"
                                class="btn btn-outline-secondary btn-sm"
                                data-action="zoom-in">
                            + Zoom
                        </button>

                        <button type="button"
                                class="btn btn-outline-secondary btn-sm"
                                data-action="rotate">
                            Rotate
                        </button>
                    </div>

                    <div class="image-crop-footer">
                        <button type="button"
                                class="btn btn-outline-secondary"
                                data-action="cancel">
                            Cancel
                        </button>

                        <button type="button"
                                class="btn btn-dark"
                                data-action="crop">
                            Use Cropped Image
                        </button>
                    </div>

                </div>
            `;

            const image = overlay.querySelector(
                ".image-crop-source"
            );

            let cropper = null;
            let settled = false;

            function cleanup() {
                if (cropper) {
                    cropper.destroy();
                    cropper = null;
                }

                URL.revokeObjectURL(objectURL);
                overlay.remove();
            }

            function finish(result, error) {
                if (settled) return;

                settled = true;
                cleanup();

                if (error) {
                    reject(error);
                } else {
                    resolve(result);
                }
            }

            overlay.querySelectorAll(
                '[data-action="cancel"]'
            ).forEach(button => {
                button.addEventListener("click", () => {
                    finish(null);
                });
            });

            overlay.addEventListener("click", event => {
                if (event.target === overlay) {
                    finish(null);
                }
            });

            overlay.querySelector(
                '[data-action="zoom-in"]'
            ).addEventListener("click", () => {
                cropper?.zoom(0.1);
            });

            overlay.querySelector(
                '[data-action="zoom-out"]'
            ).addEventListener("click", () => {
                cropper?.zoom(-0.1);
            });

            overlay.querySelector(
                '[data-action="rotate"]'
            ).addEventListener("click", () => {
                cropper?.rotate(90);
            });

            overlay.querySelector(
                '[data-action="crop"]'
            ).addEventListener("click", () => {
                if (!cropper) return;

                const canvas = cropper.getCroppedCanvas({
                    width: OUTPUT_SIZE,
                    height: OUTPUT_SIZE,
                    imageSmoothingEnabled: true,
                    imageSmoothingQuality: "high"
                });

                if (!canvas) {
                    finish(
                        null,
                        new Error("Could not crop this image.")
                    );
                    return;
                }

                const quality =
                    file.type === "image/jpeg" ||
                    file.type === "image/webp"
                        ? 0.9
                        : undefined;

                canvas.toBlob(blob => {
                    if (!blob) {
                        finish(
                            null,
                            new Error("Could not process this image.")
                        );
                        return;
                    }

                    if (blob.size > MAX_FILE_SIZE) {
                        finish(
                            null,
                            new Error(
                                "Cropped image exceeds the 5 MB limit."
                            )
                        );
                        return;
                    }

                    const nameWithoutExtension =
                        file.name.replace(/\.[^.]+$/, "");

                    const newFile = new File(
                        [blob],
                        nameWithoutExtension +
                            "-cropped" +
                            getExtension(file.type),
                        {
                            type: file.type,
                            lastModified: Date.now()
                        }
                    );

                    finish(newFile);
                }, file.type, quality);
            });

            document.body.appendChild(overlay);

            image.onload = () => {
                if (typeof Cropper === "undefined") {
                    finish(
                        null,
                        new Error("Cropper.js did not load.")
                    );
                    return;
                }

                cropper = new Cropper(image, {
                    aspectRatio: 1,
                    viewMode: 1,
                    dragMode: "move",
                    autoCropArea: 1,
                    responsive: true,
                    background: false,
                    guides: true,
                    center: true,
                    movable: true,
                    zoomable: true,
                    rotatable: true,
                    cropBoxMovable: false,
                    cropBoxResizable: false,
                    toggleDragModeOnDblclick: false
                });
            };

            image.onerror = () => {
                finish(
                    null,
                    new Error("Could not open " + file.name)
                );
            };

            image.src = objectURL;
        });
    }

async function cropFiles(fileList) {
    const files = Array.from(fileList || []);
    const croppedFiles = [];

    for (const file of files) {
        if (!ALLOWED_TYPES.includes(file.type)) {
            throw new Error(
                file.name +
                ": Only JPG, PNG, and WEBP are allowed."
            );
        }

        if (file.size > MAX_FILE_SIZE) {
            throw new Error(
                file.name + ": Image must not exceed 5 MB."
            );
        }

        // Identify the original image before cropping.
        const fingerprint = await createFingerprint(file);

        const croppedFile = await openCropper(file);

        // Cancel stops this selection batch.
        if (!croppedFile) {
            return null;
        }

        // Link the cropped file to its original image identity.
        sourceIds.set(croppedFile, fingerprint);

        croppedFiles.push(croppedFile);
    }

    return croppedFiles;
}

return {
    cropFiles,

    getSourceId(file) {
        return sourceIds.get(file);
    }
};
})();
