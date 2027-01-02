for (const form of document.querySelectorAll('form[data-source-path]')) {
  const input = form.querySelector('input');
  const output = form.querySelector('output');
  input.addEventListener('input', () => {
    output.textContent = '';
    output.removeAttribute('data-pass');
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const path = input.value.trim().replaceAll('\\', '/').replace(/^\.\//, '').replace(/^@\//, 'src/');
    const target = form.dataset.sourcePath;
    const passed = path === target || path === target.replace(/\.tsx?$/, '');
    output.toggleAttribute('data-pass', passed);
    output.textContent = passed ? form.dataset.success : form.dataset.hint;
  });
}
