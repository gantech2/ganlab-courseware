let loaderPromise = null;

/** 仅在进入工作台时按需加载 three.js（UMD 构建，MIT 许可，位于 lab/vendor/）。 */
export function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (loaderPromise) return loaderPromise;
  loaderPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('../vendor/three.min.js', import.meta.url).href;
    s.async = true;
    s.onload = () => window.THREE ? resolve(window.THREE) : reject(new Error('three.js 未正确加载'));
    s.onerror = () => reject(new Error('three.js 加载失败'));
    document.head.appendChild(s);
  });
  return loaderPromise;
}