// 只解析一个路径比较式，不执行学习者输入的代码。
for (const form of document.querySelectorAll('form[data-path-condition]')) {
  const input = form.querySelector('input');
  const output = form.querySelector('output');
  const cases = JSON.parse(form.dataset.pathCondition);

  function report(message, pass = false) {
    output.toggleAttribute('data-pass', pass);
    output.textContent = message;
  }

  input.addEventListener('input', () => report(''));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const match = /^pathname\s*(===|!==)\s*(['"])([^'"\\]*)\2$/.exec(input.value.trim());
    if (!match) {
      report('这里只填一个比较式，例如 pathname === "/units"。路径要加引号，末尾不用写 ||。');
      return;
    }
    const [, operator, , path] = match;
    const failures = [];
    for (const [current, alreadyHidden, expected] of cases) {
      const hidden = alreadyHidden || (operator === '===' ? current === path : current !== path);
      if (hidden !== expected) {
        failures.push(`${current}：应${expected ? '隐藏' : '显示'}，实际${hidden ? '隐藏' : '显示'}。`);
      }
    }
    const hint = operator === '!==' ? '想一想：不等于这个路径时，哪些页面也会命中？' : '核对路径开头的 / 和拼写。';
    if (failures.length) report([...failures, hint].join('\n'));
    else report(`${cases.length} 个示例全部通过。${form.dataset.success}`, true);
  });
}
