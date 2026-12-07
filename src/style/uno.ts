import type { Rule, UserShortcuts } from 'unocss';

export const rules: Rule[] = [
  [/^font-size-([\.\d]+)$/, ([_, num]) => ({ 'font-size': `${num}px` })],
  [/^m-([\.\d]+)$/, ([_, num]) => ({ margin: `${num}px` })],
  [/^m-r-([\.\d]+)$/, ([_, num]) => ({ 'margin-right': `${num}px` })],
  [/^m-b-([\.\d]+)$/, ([_, num]) => ({ 'margin-bottom': `${num}px` })],
  [/^m-t-([\.\d]+)$/, ([_, num]) => ({ 'margin-top': `${num}px` })],
  [/^m-l-([\.\d]+)$/, ([_, num]) => ({ 'margin-left': `${num}px` })],
  [/^p-([\.\d]+)$/, ([_, num]) => ({ padding: `${num}px` })],
  [/^p-t-([\.\d]+)$/, ([_, num]) => ({ 'padding-top': `${num}px` })],
  [/^p-r-([\.\d]+)$/, ([_, num]) => ({ 'padding-right': `${num}px` })],
  [/^p-l-([\.\d]+)$/, ([_, num]) => ({ 'padding-left': `${num}px` })],
  [/^p-b-([\.\d]+)$/, ([_, num]) => ({ 'padding-bottom': `${num}px` })],
  [/^height-([\.\d]+)$/, ([_, num]) => ({ height: `${num}vh` })],
  [/^width-([\.\d]+)$/, ([_, num]) => ({ width: `${num}px` })],
  [/^h-([\.\d]+)$/, ([_, num]) => ({ height: `${num}px` })],
  [
    'div-full',
    { width: '100%', height: '100%', margin: '0px', padding: '0px' }
  ],
  ['screen-full', { width: '100vw', height: '100vh' }],
  ['img-full', { width: '100%', 'object-fit': 'contain' }],
  ['hidden', { overflow: 'hidden' }],
  ['pointer', { cursor: 'pointer' }],
  ['overflow-auto', { overflow: 'auto' }],
  [
    'flex-between',
    {
      display: 'flex',
      'justify-content': 'space-between',
      'align-items': 'center'
    }
  ],
  [
    'flex',
    {
      display: 'flex',
      'align-items': 'center'
    }
  ],
  [
    'flex-center',
    {
      display: 'flex',
      'align-items': 'center',
      'justify-content': 'center'
    }
  ]
];

export const shortcuts: UserShortcuts = [];
