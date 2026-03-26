import { render, h } from 'vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

export const useConfirm = () => {
  const confirm = (options) => {
    return new Promise((resolve, reject) => {
      const container = document.createElement('div');
      document.body.appendChild(container);

      const vnode = h(ConfirmDialog, {
        ...options,
        resolve: () => {
          render(null, container);
          document.body.removeChild(container);
          resolve();
        },
        reject: () => {
          render(null, container);
          document.body.removeChild(container);
          reject();
        }
      });

      render(vnode, container);
    });
  };

  return { confirm };
};