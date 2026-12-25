-- Articles: written by admins, read by signed-in people while the module is open. The text is plain text with
-- "## " headings and "- " bullets; the app never treats it as HTML. Run once, after every earlier migration.

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title_fa text not null check (char_length(title_fa) between 1 and 200),
  summary_fa text not null default '' check (char_length(summary_fa) <= 500),
  body_fa text not null default '' check (char_length(body_fa) <= 30000),
  title_en text not null check (char_length(title_en) between 1 and 200),
  summary_en text not null default '' check (char_length(summary_en) <= 500),
  body_en text not null default '' check (char_length(body_en) <= 30000),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.articles enable row level security;

create policy articles_select on public.articles for select to authenticated
  using ((published and public.module_is_enabled('articles')) or public.has_role('admin'));
create policy articles_insert_admin on public.articles for insert to authenticated
  with check (public.has_role('admin'));
create policy articles_update_admin on public.articles for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy articles_delete_admin on public.articles for delete to authenticated
  using (public.has_role('admin'));

revoke all on public.articles from anon;

create function public.articles_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.articles_stamp() from public, anon, authenticated;

create trigger articles_stamp before update on public.articles
  for each row execute function public.articles_stamp();

-- The first article, carried over from 0.17.4.3.
insert into public.articles (slug, title_fa, summary_fa, body_fa, title_en, summary_en, body_en, published, created_at)
values ('bitcoin-drop',
$txt$ریزش بیت‌کوین و دلایل آن$txt$,
$txt$چرا بیت‌کوین گاهی تند و ناگهانی افت می‌کند؟ شش عامل اصلی: نقدینگی و نرخ بهره، لیکوئید شدن اهرم‌ها، خروج پول صندوق‌ها، اخبار قانونی و امنیتی، روان‌شناسی بازار و همبستگی با بازارهای جهانی.$txt$,
$txt$باز هم بیت‌کوین ریزش کرد؟ ریزش‌های تند برای بیت‌کوین عجیب نیستند؛ این دارایی ساعت‌به‌ساعت معامله می‌شود، بازار آن تعطیلی ندارد و بخش بزرگی از معاملاتش با اهرم انجام می‌شود. در ادامه، رایج‌ترین دلایلی که معمولاً پشت یک ریزش دیده می‌شوند را مرور می‌کنیم.

## ۱. نقدینگی و نرخ بهره
بیت‌کوین به‌شدت به «پول ارزان» حساس است. وقتی بانک‌های مرکزی نرخ بهره را بالا نگه می‌دارند یا نقدینگی را کم می‌کنند، دارایی‌های پرریسک از جمله رمزارزها جذابیت کمتری پیدا می‌کنند و بخشی از سرمایه به سمت اوراق و سپرده‌های کم‌ریسک می‌رود.

## ۲. لیکوئید شدن معاملات اهرمی
بخش بزرگی از معاملات رمزارز با اهرم باز می‌شود. وقتی قیمت چند درصد برخلاف جهت این معامله‌ها حرکت کند، صرافی‌ها پوزیشن‌ها را به‌اجبار می‌بندند. این بسته‌شدن‌های اجباری خودش فشار فروش تازه می‌سازد و ریزش را تندتر می‌کند؛ به این پدیده «آبشار لیکوئید شدن» می‌گویند.

## ۳. خروج پول از صندوق‌ها و نهادها
ورود صندوق‌های قابل‌معامله (ETF) و نهادها یکی از موتورهای صعود بوده است. وقتی جریان پول این ابزارها از ورودی به خروجی تبدیل شود، تقاضای مؤثر کم می‌شود و قیمت بدون حامی بزرگ می‌ماند.

## ۴. اخبار قانون‌گذاری و امنیتی
سخت‌گیری قانون‌گذاران، پرونده‌های حقوقی علیه صرافی‌ها، هک یا ورشکستگی یک پلتفرم بزرگ می‌تواند اعتماد را در چند ساعت از بین ببرد. حتی شایعهٔ این اخبار هم گاهی کافی است.

## ۵. روان‌شناسی بازار و فروش سنگین
ترس و طمع در بیت‌کوین شدیدتر از بازارهای سنتی است. فروش یک دارندهٔ بزرگ (نهنگ)، فروش ماینرها برای پوشش هزینه‌ها یا گسترش یک خبر منفی در شبکه‌های اجتماعی می‌تواند موجی از فروش هیجانی راه بیندازد.

## ۶. همبستگی با بازار جهانی
در دوره‌های «فرار از ریسک»، بیت‌کوین اغلب همراه با سهام فناوری افت می‌کند، نه برخلاف آن. بنابراین ریزش آن همیشه خبر مخصوص خودش را ندارد؛ گاهی بازتاب حال‌وهوای کل بازارهاست.

## از این ریزش‌ها چه یاد بگیریم؟
- ریزش به‌تنهایی نه نشانهٔ پایان است و نه فرصت قطعی؛ دلیل ریزش را بشناس.
- اهرم بالا همان چیزی است که یک نوسان عادی را به حذف حساب تبدیل می‌کند؛ حجم معامله را از روی حد ضرر و ریسک درصدی حساب کن.
- قبل از ورود، حد ضرر و نسبت سود به زیان را مشخص کن؛ ابزار «آزمایشگاه معاملات» همین کار را برایت انجام می‌دهد.
- هر معامله را در ژورنال ثبت کن تا الگوی اشتباه‌های تکراری‌ات را ببینی.

توجه: این نوشته آموزشی است و توصیهٔ خرید، فروش یا سرمایه‌گذاری نیست. عمداً عدد و تاریخ مشخصی در آن نیامده تا قدیمی نشود؛ برای وضعیت لحظه‌ای بازار به قیمت زندهٔ بالای صفحه و منابع خبری معتبر نگاه کن.$txt$,
$txt$Why Bitcoin falls: the main reasons$txt$,
$txt$Why does Bitcoin sometimes drop sharply? Six main factors: liquidity and rates, leverage liquidations, fund outflows, regulatory and security news, market psychology and global correlation.$txt$,
$txt$Bitcoin dropped again? Sharp falls are normal for Bitcoin: it trades around the clock, the market never closes, and a large part of the volume is leveraged. These are the most common reasons behind a drop.

## 1. Liquidity and interest rates
Bitcoin is very sensitive to cheap money. When central banks keep rates high or drain liquidity, risky assets such as crypto become less attractive and some capital moves to low-risk bonds and deposits.

## 2. Liquidation of leveraged trades
Many crypto trades are opened with leverage. When the price moves a few percent against them, exchanges close the positions by force. Those forced closes create fresh selling pressure and speed the fall up — the so-called liquidation cascade.

## 3. Outflows from funds and institutions
Exchange-traded funds (ETFs) and institutions have been one of the engines of the rally. When their money flow turns from inflow to outflow, effective demand shrinks and the price loses a big buyer.

## 4. Regulatory and security news
Tougher rules, legal cases against exchanges, a hack or the failure of a large platform can destroy confidence within hours. Even a rumour can be enough.

## 5. Market psychology and heavy selling
Fear and greed are stronger in Bitcoin than in traditional markets. A large holder (a "whale") selling, miners selling to cover costs, or a negative story spreading on social media can trigger a wave of emotional selling.

## 6. Correlation with global markets
In "risk-off" periods Bitcoin often falls together with tech stocks rather than against them. So a drop does not always have its own news; sometimes it just mirrors the mood of all markets.

## What to take from these falls
- A drop alone is neither the end nor a sure opportunity; understand why it dropped.
- High leverage turns a normal swing into a wiped-out account; size every trade from the stop loss and a percentage risk.
- Define the stop loss and reward-to-risk before entering; the Trading Lab does that calculation for you.
- Record every trade in the journal so you can see the pattern of your repeated mistakes.

Note: this text is educational and is not advice to buy, sell or invest. It deliberately has no specific numbers or dates so it does not go stale; for the current market use the live price at the top of the page and reliable news sources.$txt$,
true, '2026-12-07T00:00:00Z');

insert into public.module_state (module_id, status) values ('articles', 'disabled') on conflict do nothing;
