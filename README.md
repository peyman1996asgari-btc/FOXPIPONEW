# FOXPIPO 0.18 (milestone M0)

## اجرا روی ویندوز
پیش‌نیاز: Node LTS و Git.

```
npm run setup
npm run check
npx playwright install chromium
npm run test:e2e
git init
git add .
git commit -m "M0: tooling"
```

سپس مخزن را به GitHub ببرید. `package-lock.json` باید commit شود.

## معیار پذیرش M0
`npm run check` سبز و CI در GitHub سبز.
