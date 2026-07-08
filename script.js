const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".demo-panel");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;

    tabs.forEach((item) => item.classList.toggle("active", item === tab));
    panels.forEach((panel) => {
      const isActive = panel.dataset.panel === target;
      panel.classList.toggle("active", isActive);
      const video = panel.querySelector("video");
      if (video && !isActive) {
        video.pause();
      }
    });
  });
});

const header = document.querySelector(".site-header");

window.addEventListener(
  "scroll",
  () => {
    header.classList.toggle("scrolled", window.scrollY > 24);
  },
  { passive: true },
);

const editableSelector = [
  "main h1",
  "main h2",
  "main h3",
  "main p",
  "main li",
  "main strong",
  "main span",
  "main time",
  "main figcaption",
  "footer span",
  ".brand span",
].join(",");

const editableNodes = Array.from(document.querySelectorAll(editableSelector)).filter((node) => {
  return !node.closest(".editor-controls") && node.children.length === 0;
});

editableNodes.forEach((node, index) => {
  node.dataset.editId = String(index);
});

const editToggle = document.querySelector(".edit-toggle");
const saveEdit = document.querySelector(".save-edit");
const cancelEdit = document.querySelector(".cancel-edit");
const editorStatus = document.querySelector(".editor-status");
let originalText = new Map();

function setStatus(text) {
  editorStatus.textContent = text;
}

function setEditing(enabled) {
  document.body.classList.toggle("editing", enabled);
  editableNodes.forEach((node) => {
    node.contentEditable = enabled ? "true" : "false";
    node.spellcheck = false;
  });
  editToggle.hidden = enabled;
  saveEdit.hidden = !enabled;
  cancelEdit.hidden = !enabled;
  setStatus(enabled ? "正在编辑" : "");
}

editToggle.addEventListener("click", () => {
  originalText = new Map(editableNodes.map((node) => [node.dataset.editId, node.innerText]));
  setEditing(true);
});

cancelEdit.addEventListener("click", () => {
  editableNodes.forEach((node) => {
    node.innerText = originalText.get(node.dataset.editId) ?? node.innerText;
  });
  setEditing(false);
});

saveEdit.addEventListener("click", async () => {
  const edits = editableNodes.map((node) => ({
    id: node.dataset.editId,
    text: node.innerText.trim(),
  }));

  setStatus("保存中...");
  try {
    const response = await fetch("http://127.0.0.1:8788/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ edits }),
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(result.error || "保存失败");
    }
    setEditing(false);
    setStatus("已写入文件");
    setTimeout(() => setStatus(""), 1800);
  } catch (error) {
    setStatus("保存服务未启动");
    console.error(error);
  }
});

// Scroll-linked sequence animation
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("creative-canvas");
  const section = document.querySelector(".scroll-video-section");
  const overlay = document.querySelector(".scroll-video-overlay");

  if (canvas && section) {
    const context = canvas.getContext("2d");
    const frameCount = 58;
    const currentFrame = index => (
      `./assets/creative-frames/frame_${(index + 1).toString().padStart(4, '0')}.jpg`
    );

    const images = [];

    // Set canvas dimensions to match the extracted frames aspect ratio
    canvas.width = 3840;
    canvas.height = 2160;

    // Load initial frame immediately
    const img0 = new Image();
    img0.src = currentFrame(0);
    img0.onload = () => {
      context.drawImage(img0, 0, 0);
    };

    // Preload all frames
    for (let i = 0; i < frameCount; i++) {
      const img = new Image();
      img.src = currentFrame(i);
      images.push(img);
    }

    const updateImageOnScroll = () => {
      const rect = section.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      const scrollableDistance = rect.height - windowHeight;

      let progress = 0;
      if (rect.top <= 0 && scrollableDistance > 0) {
        progress = Math.abs(rect.top) / scrollableDistance;
        progress = Math.min(1, Math.max(0, progress));
      } else if (rect.top > 0) {
        progress = 0;
      } else {
        progress = 1;
      }

      const frameIndex = Math.min(
        frameCount - 1,
        Math.floor(progress * frameCount)
      );

      requestAnimationFrame(() => {
        if (images[frameIndex] && images[frameIndex].complete) {
          context.drawImage(images[frameIndex], 0, 0);
        }
      });

      if (overlay) {
        // 文字框往后推迟 9 帧出现（大约从第 17 帧开始）
        if (frameIndex >= 17 && progress < 0.95) {
          overlay.classList.add("visible");
        } else {
          overlay.classList.remove("visible");
        }
      }
    };

    window.addEventListener("scroll", updateImageOnScroll, { passive: true });
    updateImageOnScroll();
  }
});
