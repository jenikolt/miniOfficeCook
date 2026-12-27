// Меню, управление, установка, альбом грамот.
import { btn, el } from '../ui/dom';
import type { Kit } from './kit';
import type { Award } from './schema';
export const isTouch = () => matchMedia('(pointer: coarse)').matches;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const pic = (d: string) => {
  const s = el('span', 'pic');
  s.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
  return s;
};
const FINGER = '<path d="M20 44c-4-5-7-9-9-12-1.500-2.500 1.500-4.500 3.500-2.500L18 33V15a2.700 2.700 0 0 1 5.400 0v11l9 2c3 .700 4 2.500 3.600 5L34.500 44"/>';
const line = (d: string, title: string, text: string) => el('div', 'how', pic(d), el('p', '', el('b', '', title), text));
export function controls() {
  return isTouch()
    ? [
        line(FINGER + '<circle cx="20.700" cy="12" r="8"/>', 'Коснуться', 'Выбрать продукт, кнопку на сцене или мусор.'),
        line(FINGER + '<path d="M4 9h9M4 9l4-4M4 9l4 4M29 9h11M40 9l-4-4M40 9l-4 4"/>', 'Вести одним пальцем', 'По пятну и посуде: тереть. По вантузу: качать. Мимо дел: повернуть камеру.'),
        line('<circle cx="15" cy="30" r="5"/><circle cx="33" cy="18" r="5"/><path d="M11 36l-6 5M5 41v-6M5 41h6M37 13l6-6M43 7v6M43 7h-6"/>', 'Развести два пальца', 'Приблизить. Вести двумя пальцами: сдвинуть кадр.'),
        line('<rect x="8" y="8" width="32" height="32" rx="6"/><path d="M14 30h20M20 24h8"/>', 'Лист внизу', 'Полоска сверху сворачивает его и открывает сцену.'),
      ]
    : [
        line('<rect x="14" y="5" width="20" height="38" rx="10"/><path d="M24 5v15M14 20h20"/>', 'Левая кнопка', 'Щёлкнуть: выбрать. Вести по пятну: тереть. Вести мимо дел: повернуть камеру.'),
        line('<rect x="14" y="5" width="20" height="38" rx="10"/><path d="M24 12v7M5 24h4M39 24h4"/>', 'Колесо и правая кнопка', 'Приблизить и сдвинуть кадр.'),
        line('<rect x="5" y="14" width="38" height="20" rx="4"/><path d="M12 24h24"/>', 'Клавиши', 'Esc: назад. H: вся кухня. M: звук. Пробел: дальше. Стрелки: камера.'),
      ];
}
export function openHelp(kit: Kit, then?: () => void) {
  kit.ui.openModal({ title: 'Управление', body: [...controls(), el('div', 'acts', btn('Понятно', () => kit.ui.closeModal()))], onClose: then });
}
export function openInstall(kit: Kit) {
  kit.ui.openModal({
    title: 'Поставить на экран',
    body: [
      el('p', '', isIOS() ? 'В Safari нажмите «Поделиться» (квадрат со стрелкой вверх), затем «На экран „Домой“». Игра откроется на весь экран и будет работать без сети.' : 'Откройте меню браузера и выберите «Установить приложение» или «Добавить на главный экран». Игра будет работать без сети.'),
      el('div', 'acts', btn('Понятно', () => kit.ui.closeModal())),
    ],
  });
}
export const canInstall = () => !installed() && /^https?:$/.test(location.protocol);
export function openAlbum(kit: Kit) {
  const list = kit.ctx.save.get<Award[]>('album', []);
  kit.ui.openModal({
    title: 'Грамоты',
    wide: true,
    body: list.length
      ? [el('p', 'dim', 'Каждый обед заканчивается грамотой. Какой, зависит от вас.'), el('div', 'album', ...list.map(a => el('div', 'award r' + a.rare, el('b', '', a.title), el('p', '', a.text))))]
      : [el('p', '', 'Пока пусто. Пообедайте, и коллектив отметит ваш вклад.')],
  });
}
