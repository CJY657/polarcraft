# Domain Docs

PolariScope 采用单上下文领域模型。

## Before exploring

探索代码前，先读根目录的 `GLOSSARY.md`，再读 `docs/adr/` 中与当前任务相关的架构决策记录（ADR）。文件或目录不存在时直接继续，不提前创建空文档。

## Vocabulary

代码、测试、需求和设计文档统一使用词汇表中的术语，避开明确标注的同义词。遇到缺失或矛盾的领域概念时，用 `domain-modeling` 澄清，确认后更新 `GLOSSARY.md`。

## Architecture decisions

在 `docs/adr/` 下记录重要架构决策，文件名使用四位递增编号，例如 `0001-example-decision.md`。有第一条决策需要记录时再创建目录。

如果新方案与已有 ADR 冲突，指出对应编号、冲突内容及重新讨论的理由。
