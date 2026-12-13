// Chia sẻ bài viết — Web Share API với fallback copy-link + toast nhẹ.
// Dùng bởi ShareRow.astro và Contact.astro. Thông báo dùng chung src/lib/toast.ts.
import { toast } from './toast';

/** Giữ tên cũ cho chỗ đang gọi; nay dùng thông báo chung của cả site. */
export function studioToast(message: string): void {
  toast(message);
}

/** Sao chép URL vào clipboard. Trả về true nếu thành công. */
export async function copyLink(url: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    /* rơi xuống fallback */
  }
  // Fallback execCommand cho trình duyệt cũ / ngữ cảnh không bảo mật.
  try {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:absolute;left:-9999px;top:0;';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Gắn handler cho mọi [data-share] trong trang. */
export function initShareRows(): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLElement>('[data-share]').forEach((row) => {
    const url = row.dataset.shareUrl || window.location.href;
    const title = row.dataset.shareTitle || document.title;

    const nativeBtn = row.querySelector<HTMLButtonElement>('[data-share-native]');
    const copyBtn = row.querySelector<HTMLButtonElement>('[data-share-copy]');

    // Web Share API: chỉ hiện nút native nếu trình duyệt hỗ trợ.
    if (nativeBtn) {
      if (typeof navigator.share === 'function') {
        nativeBtn.hidden = false;
        nativeBtn.addEventListener('click', async () => {
          try {
            await navigator.share({ title, url });
          } catch {
            /* user huỷ — bỏ qua */
          }
        });
      } else {
        nativeBtn.hidden = true;
      }
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const ok = await copyLink(url);
        toast(ok ? 'Đã sao chép liên kết' : 'Không sao chép được, hãy thử lại', { type: ok ? 'success' : 'error' });
      });
    }
  });
}
