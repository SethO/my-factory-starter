const shared = {
  paths: ['spec/features/**/*.feature'],
  import: ['features/step_definitions/**/*.js'],
  format: ['progress'],
};

module.exports = {
  default: { ...shared, tags: 'not @real-agent' },
  'real-agent': { ...shared, tags: '@real-agent' },
};
