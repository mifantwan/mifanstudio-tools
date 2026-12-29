/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'color-no-hex': true,
    'selector-max-id': 0,
    'custom-property-pattern': [
      '^tc-[a-z0-9-]+$',
      { message: 'Expected custom property "%s" to use the --tc-* design-system prefix' },
    ],
    'declaration-property-value-disallowed-list': {
      'font-size': ['/\\b\\d*\\.?\\d+(?:rem|px)\\b/'],
      font: ['/\\b\\d*\\.?\\d+(?:rem|px)\\b/'],
      '/^border(-[a-z]+)*-radius$/': ['/\\b\\d*\\.?\\d+(?:(?:rem|px|em)\\b|%)/'],
      'z-index': ['/^[1-9]\\d*$/'],
    },
    'number-max-precision': 10,
    // Modern CSS & layered architecture allowances
    'no-descending-specificity': null,
    'no-duplicate-selectors': null,
    'selector-class-pattern': null,
    'selector-not-notation': null,
    'media-feature-range-notation': null,
    'import-notation': null,
    'custom-property-empty-line-before': null,
    'declaration-empty-line-before': null,
    'rule-empty-line-before': null,
    'at-rule-empty-line-before': null,
    'comment-empty-line-before': null,
    'declaration-block-no-redundant-longhand-properties': null,
    'shorthand-property-no-redundant-values': null,
  },
  overrides: [
    {
      files: ['sources/tokocece/css/tokens/**/*.css'],
      rules: {
        'color-no-hex': null,
        'declaration-property-value-disallowed-list': null,
      },
    },
  ],
};
