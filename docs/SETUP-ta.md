# Google உள்நுழைவு அமைப்பு வழிகாட்டி (தமிழ்)

இந்த வழிகாட்டி, Google login பக்கத்தில் Supabase முகவரி தெரியாமல், உங்கள் சொந்த app பெயர் தெரிய என்ன செய்ய வேண்டும் என்று சொல்கிறது.

## Supabase நீக்கப்பட்டதா?

இல்லை. Supabase இன்னும் உள்ளது. ஆனால் இப்போது அது பின்னணியில் மட்டும் வேலை செய்கிறது.

- Google-இன் சொந்த button மூலம் learner உள்நுழைகிறார். Google pop-up-இல் உங்கள் app பெயர் தெரியும்.
- Google கொடுக்கும் ID token-ஐ Supabase சரிபார்த்து session உருவாக்குகிறது.
- Claude, Cursor போன்ற AI app இணைப்புக்கும் (Allow this app? பக்கம்) Supabase தான் OAuth server. அதை நீக்கினால் சொந்த OAuth server எழுத வேண்டும். அது பெரிய, ஆபத்தான வேலை.

## படி 1: Google Cloud Console

1. https://console.cloud.google.com சென்று உங்கள் project-ஐத் திறக்கவும்.
2. **APIs & Services → Credentials** சென்று, ஏற்கனவே Supabase-க்காக உருவாக்கிய **OAuth client (Web application)** ஐத் திறக்கவும்.
3. **Authorized JavaScript origins** பகுதியில் **Add URI** அழுத்தி இவற்றைச் சேர்க்கவும்:
   - `https://உங்கள்-site.pages.dev` (அல்லது உங்கள் சொந்த domain)
   - `http://localhost:5173`
   - `http://localhost:8788`

   பாதை (path) வேண்டாம். கடைசியில் `/` வேண்டாம்.

4. **Save** அழுத்தவும். மாற்றம் செயல்பட சில நிமிடங்கள் ஆகலாம்.
5. **Google Auth Platform → Branding** சென்று:
   - **App name**: learner-களுக்குத் தெரியும் பெயர் (எ.கா. Course of AI)
   - Logo மற்றும் support email
   - **Authorized domains**: உங்கள் website domain
6. **Audience** சென்று **In production** ஆக publish செய்யவும். இல்லையென்றால் test users மட்டுமே உள்நுழைய முடியும்.
7. **Client ID** ஐ நகலெடுக்கவும். இது `...apps.googleusercontent.com` என்று முடியும். **Client secret** தேவையில்லை.

## படி 2: .env கோப்பு

project-இல் `.env` கோப்பில் இந்த வரியைச் சேர்க்கவும்:

```
VITE_GOOGLE_CLIENT_ID=1234567890-abcdefg.apps.googleusercontent.com
```

இது பொது (public) மதிப்பு. Client secret-ஐ இங்கே போட வேண்டாம்.

## படி 3: Supabase

1. Supabase dashboard → **Authentication → Providers → Google**.
2. அங்குள்ள **Client ID** படி 1-இல் உள்ள அதே Client ID ஆக இருக்க வேண்டும்.
3. **Skip nonce checks** ஐ **OFF** ஆக வைக்கவும். website ஒவ்வொரு login-உடனும் nonce அனுப்புகிறது.
4. மற்ற அமைப்புகளை (OAuth Server, Authorization path `/oauth/consent`) மாற்ற வேண்டாம்.

## படி 4: Cloudflare Pages

1. Cloudflare dashboard → உங்கள் Pages project → **Settings → Variables and Secrets** (build variables).
2. `VITE_GOOGLE_CLIENT_ID` ஐச் சேர்க்கவும்.
3. மீண்டும் build செய்து deploy செய்யவும்:

```
npm run deploy
```

GitHub இணைத்திருந்தால், புதிதாக push செய்தால் தானாக build ஆகும்.

## படி 5: சோதனை

1. Website-ஐத் திறந்து **Continue with Google** அழுத்தவும்.
2. Pop-up-இல் உங்கள் app பெயர் தெரிய வேண்டும். `supabase.co` தெரியக்கூடாது.
3. Account தேர்ந்தெடுத்தால் dashboard திறக்க வேண்டும்.
4. AI app இணைப்பையும் சோதிக்கவும்: Claude-இல் course MCP-ஐச் சேர்த்து, Allow பக்கம் சரியாக வருகிறதா என்று பார்க்கவும்.

உங்கள் கணினியில் தானியங்கி சோதனை ஓட்ட: `npm run test:google`

## பிரச்சனை வந்தால்

| பிழை                                             | காரணம்                                                                        | தீர்வு                                                                                                                                             |
| ------------------------------------------------ | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Error 400: origin_mismatch`                     | website முகவரி Authorized JavaScript origins-இல் இல்லை                        | படி 1.3-ஐச் சரிபார்க்கவும். `http`/`https` மற்றும் port சரியாக இருக்க வேண்டும்.                                                                    |
| Google button தெரியவில்லை, பழைய button தெரிகிறது | `VITE_GOOGLE_CLIENT_ID` இல்லை, அல்லது Ad blocker Google script-ஐத் தடுக்கிறது | `.env`-ஐச் சரிபார்த்து மீண்டும் build செய்யவும். Ad blocker-ஐ நிறுத்திப் பார்க்கவும். (பழைய button வேலை செய்யும், ஆனால் Supabase முகவரி தெரியும்.) |
| `Unacceptable audience in id_token`              | Supabase-இல் உள்ள Client ID வேறு                                              | படி 3.2-ஐச் சரிபார்க்கவும். இரண்டும் ஒரே ID ஆக இருக்க வேண்டும்.                                                                                    |
| `Nonces mismatch`                                | Supabase-இல் nonce விதி அல்லது பழைய build                                     | Skip nonce checks OFF என்று உறுதி செய்து, மீண்டும் deploy செய்யவும்.                                                                               |
| "Access blocked: app not verified"               | app Testing நிலையில் உள்ளது                                                   | படி 1.6: **In production** ஆக்கவும்.                                                                                                               |

## பாதுகாப்பு குறிப்புகள்

- Client ID பொது மதிப்பு. Client secret Supabase-இல் மட்டும் இருக்கும்.
- Authorized JavaScript origins பட்டியலில் உங்கள் சொந்த முகவரிகளை மட்டும் வைக்கவும்.
- Admin email கணக்குகளுக்கு Google 2-step verification இயக்கவும்.
