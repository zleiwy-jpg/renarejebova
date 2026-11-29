# Tapşırıq yoxlanışı serveri

`pages/yoxlama.html` səhifəsi şəkilləri bu serverə göndərir, server Claude API ilə yoxlayıb nəticəni qaytarır.

## Qurulma (bir dəfə)

1. https://platform.claude.com ünvanında hesab açın (hesab sahibi böyük olmalıdır), balans əlavə edin və **API açarı** yaradın. Orada aylıq xərc limiti qoyun.
2. https://dash.cloudflare.com ünvanında pulsuz hesab açın.
3. PowerShell-də:

   ```
   cd server
   npm install
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler secret put CLASS_CODE
   ```

4. `wrangler deploy` sonda ünvan göstərir (`https://rena-yoxlama.….workers.dev`). Onu `assets/js/yoxlama.js` faylının başındakı `liveServer` sətrinə yazın və saytı yayımlayın.

## Yerli sınaq

```
node local.mjs --demo
```

Sonra http://127.0.0.1:8001/pages/yoxlama.html açın, sinif kodu: `demo`.

## Vacib

- API açarını və sinif kodunu heç bir fayla yazmayın: repo hamıya açıqdır.
- Sinif kodu yayılsa, `npx wrangler secret put CLASS_CODE` ilə dəyişin.
- Anthropic yetkinlik yaşına çatmayanlar üçün məhsullardan əlavə qoruma tələb edir: https://support.claude.com/en/articles/9307344
- Süni intellekt səhv edə bilər. Qiymət yazmaq üçün müəllim yoxlaması lazımdır.
