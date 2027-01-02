/* Interface localization. Journal text, chat messages and original quotes are never translated. */
(() => {
  'use strict';
  const KEY = 'zerkalo_ui_language_v1';
  const LANGS = ['ru','uk','en'];
  let language='ru';
  try { const saved=localStorage.getItem(KEY); if(LANGS.includes(saved))language=saved; }catch(_){}
  const rows=`
Войди в ЗЕРКАЛО|Увійди в ДЗЕРКАЛО|Sign in to MIRROR
Введи email, чтобы получить одноразовый код. Пароль не нужен.|Введи email, щоб отримати одноразовий код. Пароль не потрібен.|Enter your email to receive a one-time code. No password needed.
Электронная почта|Електронна пошта|Email
Получить код|Отримати код|Get code
Код из письма|Код з листа|Code from the email
Войти|Увійти|Sign in
Изменить email|Змінити email|Change email
Отправить код ещё раз|Надіслати код ще раз|Resend code
Проверяю вход…|Перевіряю вхід…|Checking sign-in…
Дневник и переписка хранятся на этом устройстве отдельно для каждого аккаунта. При обращении к ИИ выбранные данные передаются в OpenAI. Смена телефона требует резервной копии.|Щоденник і розмови зберігаються на цьому пристрої окремо для кожного облікового запису. Під час звернення до ШІ вибрані дані передаються в OpenAI. Зміна телефону потребує резервної копії.|Your journal and conversations stay on this device, separately for each account. When using AI, selected data is sent to OpenAI. Back up your records before changing phones.
Мой аккаунт|Мій обліковий запис|My account
Пробный период · 5 дней|Пробний період · 5 днів|5-day trial
Бесплатный доступ|Безкоштовний доступ|Free access
ИИ доступен бесплатно в пределах дневных лимитов.|ШІ доступний безкоштовно в межах денних лімітів.|AI is available for free within the daily limits.
Не удалось проверить доступ к ИИ. Попробуй позже.|Не вдалося перевірити доступ до ШІ. Спробуй пізніше.|Could not check AI access. Try again later.
Каждые сутки: 30 сообщений, 3 анализа закономерностей, 3 анализа фото, до 10 минут качественного голоса. Дневник — без ограничений.|Щодоби: 30 повідомлень, 3 аналізи закономірностей, 3 аналізи фото, до 10 хвилин якісного голосу. Щоденник — без обмежень.|Daily: 30 messages, 3 pattern analyses, 3 photo analyses, up to 10 minutes of high-quality voice. Unlimited journaling.
Лимиты обновляются в полночь по UTC.|Ліміти оновлюються опівночі за UTC.|Limits reset at midnight UTC.
На сегодня лимит сообщений исчерпан. Дневник остаётся доступным.|На сьогодні ліміт повідомлень вичерпано. Щоденник залишається доступним.|Today's message limit is reached. Your journal remains available.
На сегодня лимит анализа закономерностей исчерпан.|На сьогодні ліміт аналізу закономірностей вичерпано.|Today's pattern analysis limit is reached.
На сегодня лимит анализа фото исчерпан.|На сьогодні ліміт аналізу фото вичерпано.|Today's photo analysis limit is reached.
На сегодня лимит качественного голоса исчерпан.|На сьогодні ліміт якісного голосу вичерпано.|Today's high-quality voice limit is reached.
Не удалось проверить дневной лимит. Попробуй позже.|Не вдалося перевірити денний ліміт. Спробуй пізніше.|Could not check the daily limit. Try again later.
Слишком большой профиль индивидуальности|Завеликий профіль індивідуальності|Individuality profile is too large
Доступ к ИИ до:|Доступ до ШІ до:|AI access until:
Доступ по подписке|Доступ за підпискою|Subscription access
Пробный период закончился.|Пробний період завершився.|Your trial has ended.
Дневник и резервные копии по-прежнему доступны.|Щоденник і резервні копії залишаються доступними.|Your journal and backups remain available.
Дневник и резервные копии по-прежнему доступны. Оплата пока не подключена.|Щоденник і резервні копії залишаються доступними. Оплату ще не підключено.|Your journal and backups remain available. Payments are not available yet.
Пробный период закончился. Дневник и резервные копии по-прежнему доступны.|Пробний період завершився. Щоденник і резервні копії залишаються доступними.|Your trial has ended. Your journal and backups remain available.
Не удалось проверить пробный период. Попробуй позже.|Не вдалося перевірити пробний період. Спробуй пізніше.|Could not check your access. Try again later.
Выйти из аккаунта|Вийти з облікового запису|Sign out
Не удалось выйти. Попробуй снова.|Не вдалося вийти. Спробуй ще раз.|Couldn't sign out. Try again.
Регистрация ещё не подключена.|Реєстрацію ще не підключено.|Registration is not connected yet.
Отправляю код…|Надсилаю код…|Sending code…
Код отправлен. Проверь почту и папку «Спам».|Код надіслано. Перевір пошту та папку «Спам».|Code sent. Check your email and spam folder.
Проверяю код…|Перевіряю код…|Verifying code…
Введи правильный адрес электронной почты.|Введи правильну адресу електронної пошти.|Enter a valid email address.
Регистрация пока доступна только приглашённым тестировщикам.|Реєстрація поки доступна лише запрошеним тестувальникам.|Registration is currently limited to invited testers.
Подожди перед повторным запросом кода.|Зачекай перед повторним запитом коду.|Please wait before requesting another code.
Не удалось отправить код. Попробуй позже.|Не вдалося надіслати код. Спробуй пізніше.|Couldn't send the code. Try again later.
Проверь адрес и код.|Перевір адресу та код.|Check the address and code.
Не удалось выполнить вход. Проверь код или попробуй позже.|Не вдалося увійти. Перевір код або спробуй пізніше.|Couldn't sign in. Check the code or try later.
Сервис входа временно недоступен|Сервіс входу тимчасово недоступний|Sign-in service temporarily unavailable
Нет связи с сервером. Попробуй позже.|Немає зв'язку із сервером. Спробуй пізніше.|Cannot reach the server. Try again later.
Войди в свой аккаунт|Увійди до свого облікового запису|Sign in to your account
Регистрация пока не настроена или сервис недоступен|Реєстрацію ще не налаштовано або сервіс недоступний|Registration is not configured or the service is unavailable
Аккаунт изменился. Войди снова.|Обліковий запис змінився. Увійди знову.|Account changed. Sign in again.
Дневник:|Щоденник:|Journal:
твои сообщения из Собеседника:|твої повідомлення зі Співрозмовника:|your Companion messages:
Исходные записи не изменятся. Запрос использует платный API.|Початкові записи не зміняться. Запит використовує платний API.|Original entries remain unchanged. This request uses a paid API.
Бесплатное распознавание слушает один язык:|Безкоштовне розпізнавання слухає одну мову:|Free recognition listens to one language:
сейчас язык телефона|зараз мова телефону|currently the phone language
Говорите на нём; разные языки сам различает качественный режим.|Говоріть нею; різні мови самостійно розрізняє якісний режим.|Speak in that language; quality mode detects languages automatically.
язык:|мова:|language:
ЗЕРКАЛО|ДЗЕРКАЛО|MIRROR
Зеркало|Дзеркало|Mirror
ЗЕРКАЛО — цифровой спутник жизни|ДЗЕРКАЛО — цифровий супутник життя|MIRROR — your digital companion
Познай себя|Пізнай себе|Know yourself
Простой цифровой спутник жизни|Простий цифровий супутник життя|A simple digital companion for life
Записывай мысли. Говори о важном. Замечай закономерности в своей жизни.|Записуй думки. Говори про важливе. Помічай закономірності у своєму житті.|Write down your thoughts. Talk about what matters. Notice patterns in your life.
Дневник|Щоденник|Journal
Сохраняй важные моменты жизни.|Зберігай важливі моменти життя.|Keep the moments that matter.
Собеседник|Співрозмовник|Companion
Размышляй и говори о том, что важно.|Розмірковуй і говори про те, що важливо.|Reflect and talk about what matters.
Закономерности|Закономірності|Patterns
Замечай то, что раньше ускользало от внимания.|Помічай те, що раніше вислизало з уваги.|Notice what once escaped your attention.
Дневник хранится на твоём устройстве. При обращении к ИИ необходимые сообщения и выбранные данные передаются в OpenAI для обработки.|Щоденник зберігається на твоєму пристрої. Під час звернення до ШІ необхідні повідомлення та вибрані дані передаються в OpenAI для обробки.|Your journal is stored on your device. When you use AI, the necessary messages and selected data are sent to OpenAI for processing.
Начать|Почати|Begin
Язык интерфейса|Мова інтерфейсу|Interface language
Поддержать ЗЕРКАЛО|Підтримати ДЗЕРКАЛО|Support MIRROR
Поддержка проекта добровольная и помогает его развивать.|Підтримка проєкту добровільна та допомагає його розвивати.|Support is voluntary and helps the project grow.
Ссылка для добровольной поддержки пока не подключена.|Посилання для добровільної підтримки поки не підключено.|The voluntary support link is not available yet.
Открыть ссылку поддержки|Відкрити посилання для підтримки|Open support link
Включить зеркало|Увімкнути дзеркало|Enable mirror
Разговор с ЗЕРКАЛОМ|Розмова з ДЗЕРКАЛОМ|Conversation with MIRROR
Подтвердить|Підтвердити|Confirm
Отменить|Скасувати|Cancel
Помню текущий разговор. После обновления страницы память очищается.|Пам’ятаю поточну розмову. Після оновлення сторінки пам’ять очищується.|I remember this conversation until the page is refreshed.
Напиши сообщение…|Напиши повідомлення…|Write a message…
Сообщение|Повідомлення|Message
Сказать (запись голосом)|Сказати (голосовий запис)|Speak (voice recording)
Мои записи|Мої записи|My entries
Отправить сообщение|Надіслати повідомлення|Send message
Меню|Меню|Menu
Оформление|Оформлення|Appearance
Настройки|Налаштування|Settings
Записи|Записи|Entries
Закрыть|Закрити|Close
Тема|Тема|Theme
Светлая|Світла|Light
Тёмная|Темна|Dark
Мой фон|Мій фон|My background
Фон|Фон|Background
Однотонный|Однотонний|Solid color
Изображение|Зображення|Image
Лес|Ліс|Forest
Море|Море|Sea
Звёзды|Зорі|Stars
Камин|Камін|Fireplace
Своё фото с устройства|Власне фото з пристрою|Photo from your device
Фото хранится только на этом устройстве и никуда не отправляется.|Фото зберігається лише на цьому пристрої й нікуди не надсилається.|Your photo stays on this device and is not sent anywhere.
Показать моё фото|Показати моє фото|Show my photo
Удалить моё фото с устройства|Видалити моє фото з пристрою|Remove my photo from this device
Цвет фона|Колір фону|Background color
Текст|Текст|Text
Размер:|Розмір:|Size:
Цвет текста|Колір тексту|Text color
Выравнивание|Вирівнювання|Alignment
Слева|Ліворуч|Left
По центру|По центру|Center
Справа|Праворуч|Right
Расположение разговора|Розташування розмови|Conversation position
Выше|Вище|Top
Ниже|Нижче|Bottom
Вид|Вигляд|Display
Скрыть подложку сообщений|Приховати тло повідомлень|Hide message backgrounds
Скрыть надпись «ЗЕРКАЛО»|Приховати напис «ДЗЕРКАЛО»|Hide the MIRROR label
Скрыть служебную надпись над полем сообщения|Приховати службовий напис над полем повідомлення|Hide status above the message field
Сообщения об ошибках всё равно появятся, чтобы не пропустить сбой.|Повідомлення про помилки все одно з’являтимуться, щоб не пропустити збій.|Error messages will still appear so you don't miss a problem.
↺ Вернуть стандартный вид|↺ Відновити стандартний вигляд|↺ Reset appearance
Сбрасывает только оформление. Разговоры, записи и профили не удаляются.|Скидає лише оформлення. Розмови, записи та профілі не видаляються.|Resets only appearance. Conversations, entries and profiles are kept.
Доступ ИИ к дневнику и медиа|Доступ ШІ до щоденника та медіа|AI access to journal and media
Разрешить передачу записей и выбранных фото или видео в OpenAI для общения и анализа по запросу. Автоматического анализа всех файлов нет. Разрешение можно отключить в любое время.|Дозволити передавання записів і вибраних фото або відео в OpenAI для спілкування й аналізу на запит. Автоматичного аналізу всіх файлів немає. Дозвіл можна вимкнути будь-коли.|Allow entries and selected photos or videos to be sent to OpenAI for conversation and analysis on request. Files are not automatically analyzed. You can revoke permission at any time.
Разрешить передачу записей и выбранных фото или видео в OpenAI при общении и анализе по запросу? Это может использовать платный API.|Дозволити передавання записів і вибраних фото чи відео в OpenAI під час спілкування й аналізу на запит? Це може використовувати платний API.|Allow entries and selected photos or videos to be sent to OpenAI for conversation and requested analysis? This may use a paid API.
Не удалось сохранить разрешение. Проверь настройки.|Не вдалося зберегти дозвіл. Перевір налаштування.|Could not save permission. Check the settings.
📂 ОПЫТ|📂 ДОСВІД|📂 EXPERIENCE
Чистый ИИ|Чистий ШІ|Unbiased AI
Опыт предпринимателя|Досвід підприємця|Entrepreneurial experience
Опыт свободной жизни|Досвід вільного життя|Experience of a free life
🧬 Индивидуальность|🧬 Індивідуальність|🧬 Individuality
🧬 Мой цифровой опыт|🧬 Мій цифровий досвід|🧬 My digital experience
Автоматически накапливать опыт|Автоматично накопичувати досвід|Collect experience automatically
Накоплено наблюдений:|Накопичено спостережень:|Observations collected:
Посмотреть мой опыт|Переглянути мій досвід|View my experience
Скачать мой цифровой профиль|Завантажити мій цифровий профіль|Download my digital profile
Сохранять профили на этом устройстве|Зберігати профілі на цьому пристрої|Keep profiles on this device
➕ Новый разговор|➕ Нова розмова|➕ New conversation
🎙️ Сказать|🎙️ Сказати|🎙️ Speak
⌨️ Написать|⌨️ Написати|⌨️ Write
🔍 Найти закономерности|🔍 Знайти закономірності|🔍 Find patterns
📖 Мои записи|📖 Мої записи|📖 My entries
Что хочешь сохранить?|Що хочеш зберегти?|What would you like to keep?
Сохранить|Зберегти|Save
Отмена|Скасувати|Cancel
📤 Передать записи для анализа|📤 Передати записи для аналізу|📤 Share entries for analysis
💾 Скачать резервную копию|💾 Завантажити резервну копію|💾 Download backup
📥 Восстановить записи|📥 Відновити записи|📥 Restore entries
Удалить все записи дневника|Видалити всі записи щоденника|Delete all journal entries
Удалить историю общения|Видалити історію спілкування|Delete conversation history
❌ Ошибка восстановления опыта|❌ Помилка відновлення досвіду|❌ Couldn't restore experience
Опыт пока не накоплен|Досвід ще не накопичено|No experience collected yet
Подтверждено|Підтверджено|Confirmed
Не проверено|Не перевірено|Not verified
❌ Удалить|❌ Видалити|❌ Delete
Удалить наблюдение?|Видалити спостереження?|Delete the observation?
Память изменилась в другой вкладке. Обнови страницу.|Пам’ять змінилася в іншій вкладці. Онови сторінку.|Memory changed in another tab. Refresh the page.
Ошибка удаления наблюдения|Помилка видалення спостереження|Couldn't delete the observation
❌ Ошибка сохранения профилей|❌ Помилка збереження профілів|❌ Couldn't save profiles
✅ Восстановлено профилей:|✅ Відновлено профілів:|✅ Profiles restored:
❌ Ошибка восстановления профилей|❌ Помилка відновлення профілів|❌ Couldn't restore profiles
✅ Загружено профилей:|✅ Завантажено профілів:|✅ Profiles loaded:
Активных профилей:|Активних профілів:|Active profiles:
В последний запрос передано профилей:|В останній запит передано профілів:|Profiles sent in last request:
Профили действуют до перезагрузки страницы. Для сохранения включи соответствующий переключатель.|Профілі діють до перезавантаження сторінки. Для збереження увімкни відповідний перемикач.|Profiles are active until the page reloads. To keep them, enable the save setting.
Не удалось прочитать JSON-профиль|Не вдалося прочитати JSON-профіль|Couldn't read the JSON profile
Некорректный профиль индивидуальности|Некоректний профіль індивідуальності|Invalid individuality profile
❌ Слишком большой профиль индивидуальности|❌ Завеликий профіль індивідуальності|❌ Individuality profile is too large
Память обновлена.|Пам’ять оновлено.|Memory updated.
Превышен лимит профилей|Перевищено ліміт профілів|Profile limit exceeded
Ошибка сохранения разговора|Помилка збереження розмови|Couldn't save the conversation
Новый разговор начат|Нову розмову розпочато|New conversation started
Копировать|Копіювати|Copy
Скопировать ответ ЗЕРКАЛА|Скопіювати відповідь ДЗЕРКАЛА|Copy MIRROR's reply
Скопировано|Скопійовано|Copied
Автоматическое копирование недоступно. Скопируй текст вручную:|Автоматичне копіювання недоступне. Скопіюй текст вручну:|Automatic copying isn't available. Copy the text manually:
Удалить все разговоры на этом устройстве, включая архив для закономерностей? Дневник и накопленные наблюдения останутся.|Видалити всі розмови на цьому пристрої, включно з архівом для закономірностей? Щоденник і накопичені спостереження залишаться.|Delete all conversations on this device, including the archive for pattern analysis? Your journal and collected observations will remain.
История общения удалена.|Історію спілкування видалено.|Conversation history deleted.
Не удалось удалить историю общения. Попробуй снова.|Не вдалося видалити історію спілкування. Спробуй ще раз.|Couldn't delete conversation history. Try again.
Память изменилась в другой вкладке. Обнови страницу и повтори запрос.|Пам’ять змінилася в іншій вкладці. Онови сторінку й повтори запит.|Memory changed in another tab. Refresh and try again.
✅ Память обновлена:|✅ Пам’ять оновлено:|✅ Memory updated:
✅ Наблюдение сохранено:|✅ Спостереження збережено:|✅ Observation saved:
❌ Не удалось подтвердить сохранение. Обнови страницу и проверь наблюдения.|❌ Не вдалося підтвердити збереження. Онови сторінку й перевір спостереження.|❌ Couldn't confirm the save. Refresh and check observations.
Накопление опыта выключено. Память не изменена.|Накопичення досвіду вимкнено. Пам’ять не змінено.|Experience collection is off. Memory is unchanged.
Изменение отменено. Память не изменена.|Зміну скасовано. Пам’ять не змінено.|Change canceled. Memory is unchanged.
Память изменилась. Повтори запрос.|Пам’ять змінилася. Повтори запит.|Memory changed. Try again.
Исправить ошибочные наблюдения?|Виправити помилкові спостереження?|Correct inaccurate observations?
Объединить наблюдения?|Об’єднати спостереження?|Merge observations?
Было:|Було:|Before:
Будет:|Буде:|After:
Количество:|Кількість:|Count:
Подтверди изменение или отмени его.|Підтвердь зміну або скасуй її.|Confirm or cancel the change.
ЗЕРКАЛО думает…|ДЗЕРКАЛО думає…|MIRROR is thinking…
Введи личный код доступа к ЗЕРКАЛУ:|Введи особистий код доступу до ДЗЕРКАЛА:|Enter your personal MIRROR access code:
Введи код доступа ЗЕРКАЛА|Введи код доступу до ДЗЕРКАЛА|Enter your MIRROR access code
Код не подошёл. Введи личный код доступа к ЗЕРКАЛУ ещё раз:|Код не підійшов. Введи особистий код доступу до ДЗЕРКАЛА ще раз:|Incorrect code. Enter your MIRROR access code again:
Вход отменён|Вхід скасовано|Sign-in canceled
Ошибка сервера:|Помилка сервера:|Server error:
Ответ не получен|Відповідь не отримано|No response received
Не удалось сохранить разговор в полный архив.|Не вдалося зберегти розмову до повного архіву.|Couldn't save the conversation to the full archive.
Архив сохранён; не удалось сохранить недавний чат для отображения.|Архів збережено; не вдалося зберегти нещодавній чат для відображення.|Archive saved; couldn't save the recent chat for display.
Разговор сохранён. В ответах учитываю последние 12 сообщений.|Розмову збережено. У відповідях враховую останні 12 повідомлень.|Conversation saved. I consider the last 12 messages in my replies.
Не удалось получить ответ:|Не вдалося отримати відповідь:|Couldn't get a response:
Не удалось прочитать записи. Не сохраняй новые данные, пока не проверим хранилище.|Не вдалося прочитати записи. Не зберігай нові дані, доки не перевіримо сховище.|Couldn't read entries. Don't save new data until storage is checked.
Не удалось сохранить данные. Возможно, переполнено хранилище браузера.|Не вдалося зберегти дані. Можливо, сховище браузера переповнене.|Couldn't save data. Browser storage may be full.
Сегодня,|Сьогодні,|Today,
Вчера,|Учора,|Yesterday,
Сегодня|Сьогодні|Today
Вчера|Учора|Yesterday
Без даты|Без дати|Date unknown
Открываю архив…|Відкриваю архів…|Opening archive…
Текущий анализ|Поточний аналіз|Current analysis
Архив закономерностей|Архів закономірностей|Pattern archive
К архиву|До архіву|Back to archive
Прочитано|Прочитано|Read
Новый|Новий|New
Анализ без подтверждённых связей|Аналіз без підтверджених зв’язків|Analysis without confirmed connections
Архив пока пуст. Следующий завершённый анализ появится здесь автоматически.|Архів поки порожній. Наступний завершений аналіз з’явиться тут автоматично.|The archive is empty. Your next completed analysis will appear here automatically.
Результаты и цитаты хранятся на этом устройстве отдельно от дневника. Просмотр не расходует лимит.|Результати й цитати зберігаються на цьому пристрої окремо від щоденника. Перегляд не витрачає ліміт.|Results and quotes are stored on this device separately from your journal. Viewing does not use your allowance.
Архив не входит в резервную копию дневника. Если удалить данные сайта, архив исчезнет.|Архів не входить до резервної копії щоденника. Якщо видалити дані сайту, архів зникне.|The archive is not part of the journal backup. Clearing site data will remove it.
Удалить анализ|Видалити аналіз|Delete analysis
Удалить весь архив|Видалити весь архів|Delete entire archive
Удалить этот анализ из архива? Дневник и переписка не изменятся.|Видалити цей аналіз з архіву? Щоденник і листування не зміняться.|Delete this analysis from the archive? Your journal and conversations won't change.
Удалить все сохранённые анализы? Это действие нельзя отменить. Дневник и переписка останутся.|Видалити всі збережені аналізи? Цю дію не можна скасувати. Щоденник і листування залишаться.|Delete all saved analyses? This cannot be undone. Your journal and conversations will remain.
Не удалось открыть архив. Попробуй ещё раз.|Не вдалося відкрити архів. Спробуй ще раз.|Could not open the archive. Try again.
Не удалось сохранить отметку о прочтении.|Не вдалося зберегти позначку про прочитання.|Could not save the read status.
Не удалось удалить анализ. Попробуй ещё раз.|Не вдалося видалити аналіз. Спробуй ще раз.|Could not delete the analysis. Try again.
Не удалось удалить архив. Попробуй ещё раз.|Не вдалося видалити архів. Спробуй ще раз.|Could not delete the archive. Try again.
Не удалось сохранить анализ в архиве. Скопируй результат, чтобы не потерять его.|Не вдалося зберегти аналіз в архіві. Скопіюй результат, щоб не втратити його.|Could not save the analysis in the archive. Copy it so you don't lose it.
Удалить все разговоры на этом устройстве, включая архив общения? Дневник, личные наблюдения и сохранённые анализы в архиве закономерностей останутся.|Видалити всі розмови на цьому пристрої, включно з архівом спілкування? Щоденник, особисті спостереження та збережені аналізи в архіві закономірностей залишаться.|Delete all conversations on this device, including their archive? Your journal, personal observations and saved pattern analyses will remain.
Удалить все записи? Сначала скачай резервную копию, если они важны. Сохранённые анализы и цитаты в архиве закономерностей останутся.|Видалити всі записи? Спочатку завантаж резервну копію, якщо вони важливі. Збережені аналізи й цитати в архіві закономірностей залишаться.|Delete all entries? Download a backup first if they are important. Saved analyses and quotes in the pattern archive will remain.
Анализ выполнен:|Аналіз виконано:|Analysis completed:
Удалить|Видалити|Delete
Дневник пока пуст. Оставь первую запись ниже.|Щоденник поки порожній. Залиш перший запис нижче.|Your journal is empty. Write your first entry below.
Удалить эту запись и её вложение?|Видалити цей запис і його вкладення?|Delete this entry and its attachment?
Всего записей:|Усього записів:|Total entries:
Запись удалена, но не удалось удалить вложение.|Запис видалено, але не вдалося видалити вкладення.|Entry deleted, but couldn't remove the attachment.
ЗЕРКАЛО 1 — ЗАПИСИ ДЛЯ АНАЛИЗА|ДЗЕРКАЛО — ЗАПИСИ ДЛЯ АНАЛІЗУ|MIRROR — ENTRIES FOR ANALYSIS
Количество записей:|Кількість записів:|Number of entries:
Записал.|Зберіг.|Saved.
Не удалось сохранить фото. Попробуй ещё раз.|Не вдалося зберегти фото. Спробуй ще раз.|Couldn't save the photo. Try again.
Голосовой ввод не поддерживается этим браузером. Используй «Написать».|Голосове введення не підтримується цим браузером. Скористайся «Написати».|Voice input is not supported by this browser. Use text instead.
Слушаю…|Слухаю…|Listening…
Проверь текст и нажми «Сохранить».|Перевір текст і натисни «Зберегти».|Check the text and tap Save.
Не удалось распознать речь.|Не вдалося розпізнати мовлення.|Couldn't recognize speech.
Пока мало данных.|Поки мало даних.|Not enough data yet.
Оставь несколько записей. ЗЕРКАЛО не будет придумывать закономерности при недостатке данных.|Залиш кілька записів. ДЗЕРКАЛО не вигадуватиме закономірності за браку даних.|Add a few entries. MIRROR won't invent patterns when data is insufficient.
Повторяющиеся слова|Повторювані слова|Recurring words
Повторяющихся ключевых слов пока не найдено.|Повторюваних ключових слів поки не знайдено.|No recurring keywords found yet.
Важно|Важливо|Important
Этот механизм считает слова. Он пока не устанавливает причинно-следственные связи между событиями.|Цей механізм рахує слова. Він поки не встановлює причинно-наслідкові зв’язки між подіями.|This mechanism counts words. It does not establish causal links between events.
Пока нет записей для передачи.|Поки немає записів для передавання.|No entries to share yet.
Буфер обмена недоступен|Буфер обміну недоступний|Clipboard unavailable
Выделить записи для копирования|Виділити записи для копіювання|Select entries to copy
Выдели текст и выбери «Копировать». Затем вставь его в чат ChatGPT.|Виділи текст і вибери «Копіювати». Потім встав його в чат ChatGPT.|Select the text and tap Copy. Then paste it into ChatGPT.
Автоматическое копирование недоступно. Скопируй текст из поля ниже.|Автоматичне копіювання недоступне. Скопіюй текст із поля нижче.|Automatic copying is unavailable. Copy the text from the field below.
Подготовлена резервная копия записей.|Резервну копію записів підготовлено.|Journal backup prepared.
Неверный формат|Неправильний формат|Invalid format
Восстановлено записей:|Відновлено записів:|Entries restored:
Не удалось восстановить записи. Проверь файл резервной копии.|Не вдалося відновити записи. Перевір файл резервної копії.|Couldn't restore entries. Check the backup file.
Удалить все записи? Сначала скачай резервную копию, если они важны.|Видалити всі записи? Спочатку завантаж резервну копію, якщо вони важливі.|Delete all entries? Download a backup first if they are important.
Записи удалены.|Записи видалено.|Entries deleted.
История разговора сохраняется на этом устройстве.|Історія розмови зберігається на цьому пристрої.|Conversation history is stored on this device.
IndexedDB недоступна|IndexedDB недоступна|IndexedDB unavailable
Не удалось открыть изображение|Не вдалося відкрити зображення|Couldn't open the image
Не удалось обработать изображение|Не вдалося обробити зображення|Couldn't process the image
Камера работает только по защищённому адресу (https).|Камера працює лише за захищеною адресою (https).|The camera only works on a secure address (HTTPS).
Камера недоступна в этом браузере.|Камера недоступна в цьому браузері.|The camera is unavailable in this browser.
Доступ к камере не разрешён. Разрешите камеру для этого сайта в настройках браузера и попробуйте снова.|Доступ до камери не дозволено. Дозволь камеру для цього сайту в налаштуваннях браузера й спробуй ще раз.|Camera access denied. Allow camera access for this site in browser settings and try again.
Фронтальная камера не найдена.|Фронтальну камеру не знайдено.|Front camera not found.
Камера занята другим приложением.|Камера зайнята іншим застосунком.|The camera is in use by another app.
Не удалось включить камеру.|Не вдалося увімкнути камеру.|Couldn't start the camera.
Свой цвет|Власний колір|Custom color
Моё фото|Моє фото|My photo
Не удалось сохранить фото:|Не вдалося зберегти фото:|Couldn't save the photo:
ошибка|помилка|error
Удалить своё фото с этого устройства?|Видалити власне фото з цього пристрою?|Remove your photo from this device?
Вернуть стандартный вид? Разговоры, записи и профили останутся.|Відновити стандартний вигляд? Розмови, записи й профілі залишаться.|Reset appearance? Conversations, entries and profiles will remain.
Слушаю… Говори. Нажми «Сказать» ещё раз, чтобы закончить.|Слухаю… Говори. Натисни «Сказати» ще раз, щоб завершити.|Listening… Speak. Tap Speak again to finish.
Слышу:|Чую:|Hearing:
Нет доступа к микрофону. Разреши микрофон для этого сайта и попробуй снова.|Немає доступу до мікрофона. Дозволь мікрофон для цього сайту й спробуй ще раз.|Microphone access denied. Allow it for this site and try again.
Распознавание речи выключено. На iPhone: Настройки → Основные → Клавиатура → Диктовка.|Розпізнавання мовлення вимкнено. На iPhone: Налаштування → Основні → Клавіатура → Диктування.|Speech recognition is off. On iPhone: Settings → General → Keyboard → Dictation.
Ничего не услышал. Попробуй ещё раз или используй «Написать».|Нічого не почув. Спробуй ще раз або скористайся «Написати».|I didn't hear anything. Try again or use text.
Мой дневник|Мій щоденник|My journal
Записи дневника|Записи щоденника|Journal entries
Что сейчас у тебя в голове?|Що зараз у тебе в голові?|What's on your mind?
Новая запись дневника|Новий запис щоденника|New journal entry
Новая запись|Новий запис|New entry
Книга|Книга|Book
О ЗЕРКАЛЕ|ПРО ДЗЕРКАЛО|ABOUT MIRROR
ЗЕРКАЛО — персональный ИИ-спутник, который помогает тебе лучше понять себя, замечать свои мысли, эмоции и повторяющиеся закономерности жизни.|ДЗЕРКАЛО — персональний ШІ-супутник, який допомагає тобі краще зрозуміти себе, помічати свої думки, емоції та повторювані закономірності життя.|MIRROR is a personal AI companion that helps you understand yourself better and notice your thoughts, emotions and recurring patterns in your life.
Веди дневник, общайся текстом или голосом, исследуй свои реакции и наблюдай, как меняешься со временем.|Веди щоденник, спілкуйся текстом або голосом, досліджуй свої реакції та спостерігай, як змінюєшся з часом.|Keep a journal, talk by text or voice, explore your reactions and see how you change over time.
ЗЕРКАЛО не судит, не навязывает убеждений и не решает за тебя, как жить.|ДЗЕРКАЛО не засуджує, не нав’язує переконань і не вирішує за тебе, як жити.|MIRROR does not judge, impose beliefs or decide how you should live.
Не учитель. Не наставник. Не судья.|Не вчитель. Не наставник. Не суддя.|Not a teacher. Not a mentor. Not a judge.
Спутник, который помогает тебе увидеть себя.|Супутник, який допомагає тобі побачити себе.|A companion that helps you see yourself.
Меню дневника|Меню щоденника|Journal menu
Обычный вид|Звичайний вигляд|Standard view
Оформление старинной книги|Оформлення старовинної книги|Vintage book view
Вернуть обычный вид дневника|Повернути звичайний вигляд щоденника|Return to the standard journal view
Эффект пера|Ефект пера|Feather effect
Включить или выключить эффект пера|Увімкнути або вимкнути ефект пера|Toggle the feather effect
Развернуть запись|Розгорнути запис|Expand entry
Свернуть|Згорнути|Minimize
Свернуть запись, не удаляя черновик|Згорнути запис, не видаляючи чернетку|Minimize without deleting the draft
Очистить черновик? Несохранённый текст и вложение будут удалены.|Очистити чернетку? Незбережений текст і вкладення буде видалено.|Clear the draft? Unsaved text and attachments will be removed.
Голос|Голос|Voice
Записать голосом|Записати голосом|Record by voice
Очистить черновик|Очистити чернетку|Clear draft
Я слушаю.|Я слухаю.|I'm listening.
Скопировать записи для анализа|Скопіювати записи для аналізу|Copy entries for analysis
Данные|Дані|Data
Разделы ЗЕРКАЛА|Розділи ДЗЕРКАЛА|MIRROR sections
Хранилище занято|Сховище зайняте|Storage is busy
Ошибка хранилища|Помилка сховища|Storage error
Прикрепить фото или видео|Додати фото або відео|Attach photo or video
Вложить|Додати|Attach
Убрать вложение|Прибрати вкладення|Remove attachment
Фото дневника|Фото щоденника|Journal photo
Выбери фотографию или видео.|Вибери фотографію або відео.|Choose a photo or video.
Заменить|Замінити|Replace
Загрузка файла…|Завантаження файлу…|Loading file…
Файл не найден на устройстве.|Файл не знайдено на пристрої.|File not found on device.
Скачать видео|Завантажити відео|Download video
Скачать фото|Завантажити фото|Download photo
Не удалось открыть файл.|Не вдалося відкрити файл.|Couldn't open the file.
Диктовка завершена. Проверь текст и сохрани.|Диктування завершено. Перевір текст і збережи.|Dictation finished. Check the text and save.
Стоп…|Стоп…|Stop…
Завершаю диктовку…|Завершую диктування…|Finishing dictation…
Распознавание прервано. Текст сохранён в черновике. Нажми микрофон для продолжения.|Розпізнавання перервано. Текст збережено в чернетці. Натисни мікрофон для продовження.|Recognition interrupted. Your text is kept in the draft. Tap the microphone to continue.
Микрофон недоступен. Черновик сохранён.|Мікрофон недоступний. Чернетку збережено.|Microphone unavailable. Draft saved.
Диктовка не поддерживается этим браузером.|Диктування не підтримується цим браузером.|Dictation is not supported by this browser.
Стоп|Стоп|Stop
Слушаю… Делай паузы и продолжай говорить.|Слухаю… Роби паузи та продовжуй говорити.|Listening… Pause and keep speaking.
Не удалось прочитать фото|Не вдалося прочитати фото|Couldn't read the photo
Не удалось подготовить фото|Не вдалося підготувати фото|Couldn't prepare the photo
Наблюдение ИИ:|Спостереження ШІ:|AI observation:
Повторить анализ фото|Повторити аналіз фото|Analyze photo again
Проанализировать фото|Проаналізувати фото|Analyze photo
Передать уменьшенную копию выбранного фото в OpenAI для анализа? Это платный запрос. Оригинал не изменится, описание будет сохранено на этом устройстве.|Передати зменшену копію вибраного фото в OpenAI для аналізу? Це платний запит. Оригінал не зміниться, опис буде збережено на цьому пристрої.|Send a reduced copy of the selected photo to OpenAI for analysis? This is a paid request. The original won't change; the description will stay on this device.
ЗЕРКАЛО рассматривает фото…|ДЗЕРКАЛО розглядає фото…|MIRROR is looking at the photo…
Фото не найдено|Фото не знайдено|Photo not found
Анализ отменён|Аналіз скасовано|Analysis canceled
Анализ отменён.|Аналіз скасовано.|Analysis canceled.
Сервис не ответил|Сервіс не відповів|Service did not respond
Наблюдение сохранено|Спостереження збережено|Observation saved
Запись уже удалена|Запис уже видалено|Entry already deleted
Не удалось сохранить наблюдение:|Не вдалося зберегти спостереження:|Couldn't save observation:
Повреждён локальный архив общения|Пошкоджено локальний архів спілкування|Local conversation archive is corrupted
Некорректное сообщение|Некоректне повідомлення|Invalid message
Архив общения недоступен. Попробуй открыть ЗЕРКАЛО снова.|Архів спілкування недоступний. Спробуй відкрити ДЗЕРКАЛО знову.|Conversation archive unavailable. Try opening MIRROR again.
Не удалось прочитать историю общения|Не вдалося прочитати історію спілкування|Couldn't read conversation history
Всё время|За весь час|All time
Предыдущий:|Попередній:|Previous:
Текущий:|Поточний:|Current:
дневник:|щоденник:|journal:
сообщения:|повідомлення:|messages:
Старые сообщения без дат сохранены, но не участвуют в анализе по времени.|Старі повідомлення без дат збережено, але вони не беруть участі в аналізі за часом.|Old undated messages are kept but excluded from time-based analysis.
Передать выбранные данные в OpenAI для анализа?|Передати вибрані дані в OpenAI для аналізу?|Send the selected data to OpenAI for analysis?
Дневник:|Щоденник:|Journal:
твои сообщения из Собеседника:|твої повідомлення зі Співрозмовника:|your messages from Companion:
Исходные записи не изменятся. Запрос использует платный API.|Вихідні записи не зміняться. Запит використовує платний API.|Original entries won't change. The request uses a paid API.
Слишком много данных для одного анализа (максимум 500 записей и сообщений, 120 000 символов). Выбери меньший период. История сохранена без сокращения.|Забагато даних для одного аналізу (максимум 500 записів і повідомлень, 120 000 символів). Вибери менший період. Історію збережено без скорочення.|Too much data for one analysis (maximum 500 entries and messages, 120,000 characters). Choose a shorter period. Your full history is kept.
Пока мало записей для сравнения. Выбери более длинный период, чтобы я мог заметить изменения.|Поки мало записів для порівняння. Вибери довший період, щоб я міг помітити зміни.|There aren't enough entries to compare yet. Choose a longer period so I can notice changes.
В выбранных периодах слишком много записей для одного анализа. Выбери меньший период.|У вибраних періодах забагато записів для одного аналізу. Вибери менший період.|Too many entries in the selected periods. Choose a shorter period.
Доступ к дневнику отключён.|Доступ до щоденника вимкнено.|Journal access is disabled.
Сервер не ответил|Сервер не відповів|Server did not respond
Некорректный ответ сервера|Некоректна відповідь сервера|Invalid server response
Я пока не вижу изменения между этими периодами, которое мог бы подтвердить твоими записями.|Я поки не бачу зміни між цими періодами, яку міг би підтвердити твоїми записами.|I don't yet see a change between these periods that I can confirm from your entries.
Попробуй взять более длинный период.|Спробуй вибрати довший період.|Try a longer period.
Пока не вижу связи, которую могу подтвердить. Попробуй выбрать более длинный период или вернуться к анализу, когда накопится больше наблюдений.|Поки не бачу зв’язку, який можу підтвердити. Спробуй вибрати довший період або повернутися до аналізу, коли накопичиться більше спостережень.|I can't confirm a connection yet. Try a longer period or return when you have collected more observations.
В этих периодах очень разное количество записей, поэтому сравнение пока предварительное.|У цих періодах дуже різна кількість записів, тому порівняння поки попереднє.|These periods have very different numbers of entries, so this comparison is preliminary.
Что пока неясно:|Що поки незрозуміло:|What's still unclear:
Основания:|Підстави:|Evidence:
Что я замечаю сейчас (не сравнение с прошлым)|Що я помічаю зараз (не порівняння з минулим)|What I notice now (not a comparison with the past)
Для анализа дневника в разговоре включи «Доступ ИИ к дневнику и медиа» в настройках. Можно также запустить анализ отдельно во вкладке «Закономерности».|Для аналізу щоденника в розмові увімкни «Доступ ШІ до щоденника та медіа» в налаштуваннях. Можна також запустити аналіз окремо у вкладці «Закономірності».|To analyze your journal in conversation, enable AI access to journal and media in Settings. You can also run an analysis in Patterns.
Период анализа|Період аналізу|Analysis period
Последние 7 дней|Останні 7 днів|Last 7 days
Последние 30 дней|Останні 30 днів|Last 30 days
Последние 3 месяца|Останні 3 місяці|Last 3 months
Сравнить с предыдущим периодом|Порівняти з попереднім періодом|Compare with the previous period
Дневник и твои сообщения из Собеседника|Щоденник і твої повідомлення зі Співрозмовника|Journal and your Companion messages
Сравнить периоды|Порівняти періоди|Compare periods
Найти закономерности|Знайти закономірності|Find patterns
Не удалось прочитать дневник. Записи не изменены.|Не вдалося прочитати щоденник. Записи не змінено.|Couldn't read the journal. Entries are unchanged.
ЗЕРКАЛО подготавливает записи…|ДЗЕРКАЛО готує записи…|MIRROR is preparing entries…
ЗЕРКАЛО сравнивает периоды…|ДЗЕРКАЛО порівнює періоди…|MIRROR is comparing periods…
ЗЕРКАЛО ищет связи между записями…|ДЗЕРКАЛО шукає зв’язки між записами…|MIRROR is finding connections between entries…
Источники:|Джерела:|Sources:
Старые сообщения без дат сохранены, но не вошли в анализ.|Старі повідомлення без дат збережено, але вони не ввійшли до аналізу.|Undated older messages are kept but excluded from analysis.
Что я замечаю сейчас|Що я помічаю зараз|What I notice now
Повторяющееся наблюдение|Повторюване спостереження|Recurring observation
Возможная связь|Можливий зв’язок|Possible connection
Сопоставление периодов|Зіставлення періодів|Period comparison
Пока не вижу достаточно обоснованных связей. Продолжай записывать наблюдения — со временем могут появиться новые связи.|Поки не бачу достатньо обґрунтованих зв’язків. Продовжуй записувати спостереження — з часом можуть з’явитися нові зв’язки.|I don't see sufficiently supported connections yet. Keep recording observations — new connections may emerge over time.
Пока не вижу достаточно обоснованных связей. Попробуй выбрать более длинный период или вернуться к анализу позже.|Поки не бачу достатньо обґрунтованих зв’язків. Спробуй вибрати довший період або повернутися до аналізу пізніше.|I don't see sufficiently supported connections yet. Try a longer period or return to the analysis later.
На чём основано|На чому засновано|Based on
Предыдущий ·|Попередній ·|Previous ·
Текущий ·|Поточний ·|Current ·
Скопировать анализ|Скопіювати аналіз|Copy analysis
Не удалось выполнить анализ:|Не вдалося виконати аналіз:|Couldn't run the analysis:
Нова (женский)|Нова (жіночий)|Nova (female)
Шиммер (женский)|Шиммер (жіночий)|Shimmer (female)
Корал (женский)|Корал (жіночий)|Coral (female)
Сейдж (спокойный)|Сейдж (спокійний)|Sage (calm)
Эллой (нейтральный)|Еллой (нейтральний)|Alloy (neutral)
Эхо (мужской)|Ехо (чоловічий)|Echo (male)
Оникс (низкий мужской)|Онікс (низький чоловічий)|Onyx (deep male)
Эш (мужской)|Еш (чоловічий)|Ash (male)
Медленно|Повільно|Slow
Чуть медленнее|Трохи повільніше|A bit slower
Обычно|Звичайно|Normal
Чуть быстрее|Трохи швидше|A bit faster
Быстро|Швидко|Fast
Короткая (~1,5 с)|Коротка (~1,5 с)|Short (~1.5 s)
Средняя (~2 с)|Середня (~2 с)|Medium (~2 s)
Длинная (~3 с)|Довга (~3 с)|Long (~3 s)
Голосовой режим|Голосовий режим|Voice mode
Говорить / перебить|Говорити / перебити|Speak / interrupt
Качественный голос|Якісний голос|High-quality voice
Бесплатный голос|Безкоштовний голос|Free voice
язык:|мова:|language:
украинский|українська|Ukrainian
русский|російська|Russian
английский|англійська|English
На iPhone в приложении с главного экрана бесплатное распознавание речи не работает (ограничение iOS). Откройте ЗЕРКАЛО в Safari или включите качественный голос.|На iPhone у застосунку з головного екрана безкоштовне розпізнавання мовлення не працює (обмеження iOS). Відкрий ДЗЕРКАЛО в Safari або увімкни якісний голос.|On iPhone, free speech recognition doesn't work in the home-screen app (an iOS limitation). Open MIRROR in Safari or enable high-quality voice.
Не удалось получить ответ|Не вдалося отримати відповідь|Couldn't get a response
Месячный лимит качественного голоса исчерпан.|Місячний ліміт якісного голосу вичерпано.|Monthly high-quality voice limit reached.
Лимит качественного голоса на сегодня исчерпан.|Денний ліміт якісного голосу вичерпано.|Daily high-quality voice limit reached.
Качественный голос выключен.|Якісний голос вимкнено.|High-quality voice is off.
Качественный голос недоступен.|Якісний голос недоступний.|High-quality voice unavailable.
Сейчас бесплатный.|Зараз безкоштовний.|Using free voice now.
Сейчас бесплатный голос|Зараз безкоштовний голос|Using free voice now
Можно продолжить текстом.|Можна продовжити текстом.|You can continue by text.
Слышу…|Чую…|I hear you…
Распознаю…|Розпізнаю…|Recognizing…
Не расслышал из-за сбоя связи|Не розчув через збій зв’язку|Couldn't hear due to a connection issue
Повторите, пожалуйста|Повтори, будь ласка|Please repeat
Готовлю голос…|Готую голос…|Preparing voice…
Сбой качественной озвучки, этот ответ читает голос устройства.|Збій якісного озвучення, цю відповідь читає голос пристрою.|High-quality voice failed; your device will read this reply.
ЗЕРКАЛО говорит|ДЗЕРКАЛО говорить|MIRROR is speaking
Начните говорить или нажмите круг, чтобы перебить|Почни говорити або натисни коло, щоб перебити|Speak or tap the circle to interrupt
Нажмите круг и говорите|Натисни коло й говори|Tap the circle and speak
Нет доступа к распознаванию. Включите Диктовку: Настройки → Основные → Клавиатура.|Немає доступу до розпізнавання. Увімкни диктування: Налаштування → Основні → Клавіатура.|Speech recognition access denied. Enable Dictation in Settings → General → Keyboard.
Нет доступа к микрофону.|Немає доступу до мікрофона.|Microphone access denied.
Распознавание речи на этом устройстве недоступно. Можно продолжить текстом.|Розпізнавання мовлення на цьому пристрої недоступне. Можна продовжити текстом.|Speech recognition is unavailable on this device. You can continue by text.
Нажмите круг, чтобы перебить|Натисни коло, щоб перебити|Tap the circle to interrupt
Подтвердите или отмените изменение памяти на экране|Підтвердь або скасуй зміну пам’яті на екрані|Confirm or cancel the memory change on screen
Потом разговор продолжится|Потім розмова продовжиться|Then the conversation will continue
Слушаю… Говорите|Слухаю… Говори|Listening… Speak
Голосовой режим не поддерживается этим устройством. Можно общаться текстом.|Голосовий режим не підтримується цим пристроєм. Можна спілкуватися текстом.|Voice mode is not supported on this device. You can use text.
Включаю микрофон…|Вмикаю мікрофон…|Turning on microphone…
Без кода доступа качественный голос не работает.|Без коду доступу якісний голос не працює.|High-quality voice requires an access code.
Нет доступа к микрофону. Разрешите микрофон для этого сайта.|Немає доступу до мікрофона. Дозволь мікрофон для цього сайту.|Microphone access denied. Allow the microphone for this site.
Не удалось включить микрофон.|Не вдалося увімкнути мікрофон.|Couldn't start the microphone.
Голосовой режим выключен: приложение свернули.|Голосовий режим вимкнено: застосунок згорнуто.|Voice mode stopped because the app was minimized.
🎙 Голосовой режим|🎙 Голосовий режим|🎙 Voice mode
Качественный|Якісний|High quality
Бесплатный|Безкоштовний|Free
Язык речи|Мова мовлення|Speech language
Автоматически|Автоматично|Automatic
Голос (качественный режим)|Голос (якісний режим)|Voice (high-quality mode)
Голос (бесплатный режим)|Голос (безкоштовний режим)|Voice (free mode)
Женский|Жіночий|Female
Мужской|Чоловічий|Male
Скорость речи|Швидкість мовлення|Speech rate
Пауза перед отправкой|Пауза перед надсиланням|Pause before sending
Сколько молчать, чтобы фраза ушла. Длиннее — можно подумать посреди фразы.|Скільки мовчати, щоб фраза надіслалася. Довша пауза дає час подумати посеред фрази.|How long to wait before sending. A longer pause gives you time to think mid-sentence.
На iPhone в бесплатном режиме пауза короткая: так работает распознавание Safari.|На iPhone у безкоштовному режимі пауза коротка: так працює розпізнавання Safari.|On iPhone, the free mode uses a short pause due to Safari speech recognition.
Живой голос и разговор без кнопок. Использует платный сервис, действуют дневной и месячный лимиты.|Живий голос і розмова без кнопок. Використовує платний сервіс, діють денний і місячний ліміти.|Natural voice and hands-free conversation. Uses a paid service with daily and monthly limits.
В приложении с главного экрана iPhone бесплатное распознавание речи не работает (ограничение iOS): используйте качественный голос или откройте ЗЕРКАЛО в Safari.|У застосунку з головного екрана iPhone безкоштовне розпізнавання мовлення не працює (обмеження iOS): скористайся якісним голосом або відкрий ДЗЕРКАЛО в Safari.|In the iPhone home-screen app, free speech recognition is unavailable (an iOS limitation). Use high-quality voice or open MIRROR in Safari.
Бесплатно, средствами устройства. На iPhone: нажмите круг и говорите.|Безкоштовно, засобами пристрою. На iPhone: натисни коло й говори.|Free, using your device. On iPhone, tap the circle and speak.
Бесплатно, средствами устройства. Качество голоса зависит от телефона.|Безкоштовно, засобами пристрою. Якість голосу залежить від телефона.|Free, using your device. Voice quality depends on your phone.
Бесплатный режим не поддерживается этим устройством.|Безкоштовний режим не підтримується цим пристроєм.|Free mode is not supported on this device.
Настройки → Универсальный доступ → Устный контент → Голоса.|Налаштування → Доступність → Усний вміст → Голоси.|Settings → Accessibility → Spoken Content → Voices.
настройки синтеза речи устройства (Google).|налаштування синтезу мовлення пристрою (Google).|device text-to-speech settings (Google).
Параметры Windows → Время и язык → Речь → Добавить голоса.|Параметри Windows → Час і мова → Мовлення → Додати голоси.|Windows Settings → Time & language → Speech → Add voices.
Метод не поддерживается|Метод не підтримується|Method not supported
Сервер не настроен|Сервер не налаштовано|Server not configured
Неверный код доступа|Неправильний код доступу|Incorrect access code
Нужен код доступа|Потрібен код доступу|Access code required
Введите сообщение|Введи повідомлення|Enter a message
Сообщение слишком длинное|Повідомлення задовге|Message is too long
Проверь баланс и лимиты OpenAI API|Перевір баланс і ліміти OpenAI API|Check your OpenAI API balance and limits
OpenAI не принял запрос|OpenAI не прийняв запит|OpenAI rejected the request
Необходимо разрешение на анализ записей|Потрібен дозвіл на аналіз записів|Permission is required to analyze entries
Для начала нужно хотя бы три записи|Для початку потрібно хоча б три записи|At least three entries are needed to start
Прикрепить фото|Додати фото|Attach photo
Выбранное фото|Вибране фото|Selected photo
Убрать фото|Прибрати фото|Remove photo
Дождись ответа Собеседника|Дочекайся відповіді Співрозмовника|Wait for the Companion's reply
Выбери фотографию|Вибери фотографію|Choose a photo
Фото больше 20 МБ|Фото більше 20 МБ|Photo is larger than 20 MB
Заменить уже прикреплённое фото?|Замінити вже додане фото?|Replace the attached photo?
Фото из дневника. Напиши или произнеси вопрос. Фото отправится только после подтверждения.|Фото зі щоденника. Напиши або промов запитання. Фото буде надіслано лише після підтвердження.|Photo from the journal. Type or speak a question. The photo is sent only after confirmation.
Фото прикреплено. Напиши или произнеси вопрос. Фото отправится только после подтверждения.|Фото додано. Напиши або промов запитання. Фото буде надіслано лише після підтвердження.|Photo attached. Type or speak a question. The photo is sent only after confirmation.
Фото не выбрано|Фото не вибрано|No photo selected
Обсудить с Собеседником|Обговорити зі Співрозмовником|Discuss with Companion
Не удалось выбрать фото|Не вдалося вибрати фото|Couldn't select the photo
Отправить выбранное фото в OpenAI вместе с вопросом? Уменьшенная копия останется в истории чата только на этом устройстве. В дневник фото не попадёт автоматически.|Надіслати вибране фото в OpenAI разом із запитанням? Зменшена копія залишиться в історії чату лише на цьому пристрої. Фото не буде автоматично додано до щоденника.|Send the selected photo to OpenAI with your question? A smaller copy stays in chat history on this device only. The photo will not be added to your journal automatically.
Что видно на этом фото?|Що видно на цьому фото?|What is visible in this photo?
[Фото приложено к этому сообщению]|[Фото додано до цього повідомлення]|[Photo attached to this message]
Нужно разрешение на передачу фото|Потрібен дозвіл на передавання фото|Permission is required to send the photo
Подготавливаю фото…|Готую фото…|Preparing photo…
Фото в переписке|Фото в розмові|Photo in conversation
Фото недоступно на этом устройстве.|Фото недоступне на цьому пристрої.|Photo unavailable on this device.
Не удалось сохранить фото в истории чата. Оно доступно до закрытия страницы.|Не вдалося зберегти фото в історії чату. Воно доступне до закриття сторінки.|Could not save the photo in chat history. It is available until the page closes.
`;
  const dict=new Map();
  for(const line of rows.trim().split('\n')){
    const parts=line.split('|'); if(parts.length===3)dict.set(parts[0],{uk:parts[1],en:parts[2]});
  }
  const key=s=>s.trim().replace(/\s+/g,' ');
  // Anchored templates for numbers and dynamic UI status, never run inside journal or message content.
  const patterns=[
    [/^Файл слишком большой\. Максимум (\d+) МБ\.$/,m=>['Файл завеликий. Максимум '+m[1]+' МБ.','File too large. Maximum '+m[1]+' MB.']],
    [/^Скопировано записей: (\d+)\. Теперь открой чат ChatGPT, вставь текст и отправь его\.$/,m=>['Скопійовано записів: '+m[1]+'. Відкрий чат ChatGPT, встав текст і надішли його.','Entries copied: '+m[1]+'. Open ChatGPT, paste the text and send it.']],
    [/^В файле (\d+) записей\. Добавить их к текущим\? Дубликаты могут сохраниться\.$/,m=>['У файлі '+m[1]+' записів. Додати їх до поточних? Можуть залишитися дублікати.','The file contains '+m[1]+' entries. Add them to your current entries? Duplicates may remain.']],
    [/^Источники: (\d+) сейчас · (\d+) раньше$/,m=>['Джерела: '+m[1]+' зараз · '+m[2]+' раніше','Sources: '+m[1]+' now · '+m[2]+' earlier']],
    [/^Источники: (\d+) · дневник и общение$/,m=>['Джерела: '+m[1]+' · щоденник і спілкування','Sources: '+m[1]+' · journal and conversation']],
    [/^(\d+) упоминания\. Это наблюдение, а не доказанная закономерность\.$/,m=>[m[1]+' згадок. Це спостереження, а не доведена закономірність.',m[1]+' mentions. This is an observation, not an established pattern.']]
  ];
  patterns.push(
    [/^Пока мало данных: (\d+) записей и сообщений\. Нужно хотя бы три\.$/,m=>['Поки мало даних: '+m[1]+' записів і повідомлень. Потрібно щонайменше три.','Not enough data yet: '+m[1]+' entries and messages. At least three are needed.']],
    [/^За текущий период у меня (\d+) записей и сообщений, а за предыдущий — (\d+)\. По ним пока нельзя уверенно сказать, что изменилось\.$/,m=>['За поточний період у мене '+m[1]+' записів і повідомлень, а за попередній — '+m[2]+'. Поки не можу впевнено сказати, що змінилося.','I have '+m[1]+' entries and messages for this period and '+m[2]+' for the previous one. I cannot confidently say what changed yet.']]
  );
  patterns.push(
    [/^Бесплатный голос(?: \((.*?)\))? · язык: (русский|украинский|английский)$/,m=>['Безкоштовний голос'+(m[1]?' ('+m[1]+')':'')+' · мова: '+({русский:'російська',украинский:'українська',английский:'англійська'})[m[2]],'Free voice'+(m[1]?' ('+m[1]+')':'')+' · language: '+({русский:'Russian',украинский:'Ukrainian',английский:'English'})[m[2]]]],
    [/^Бесплатное распознавание слушает один язык: (сейчас язык телефона \()?((?:русский|украинский|английский))(?:\))?\. Говорите на нём; разные языки сам различает качественный режим\.$/,m=>['Безкоштовне розпізнавання слухає одну мову: '+(m[1]?'зараз мова телефону (':'')+({русский:'російська',украинский:'українська',английский:'англійська'})[m[2]]+(m[1]?')':'')+'. Говоріть нею; якісний режим сам розрізняє мови.','Free recognition listens to one language: '+(m[1]?'currently the phone language (':'')+({русский:'Russian',украинский:'Ukrainian',английский:'English'})[m[2]]+(m[1]?')':'')+'. Speak in that language; quality mode detects languages automatically.']]
  );
  patterns.push(
    [/^Активных профилей: (\d+) из (\d+)$/,m=>['Активних профілів: '+m[1]+' з '+m[2],'Active profiles: '+m[1]+' of '+m[2]]],
    [/^В последний запрос передано профилей: (\d+)$/,m=>['В останній запит передано профілів: '+m[1],'Profiles sent in last request: '+m[1]]]
  );
  const prefixes=['Накоплено наблюдений:','Всего записей:','✅ Восстановлено профилей:','✅ Загружено профилей:','✅ Память обновлена:','✅ Наблюдение сохранено:','Ошибка сервера:','Не удалось получить ответ:','Не удалось сохранить фото:','Не удалось сохранить наблюдение:','Не удалось выполнить анализ:','Восстановлено записей:','Слышу:'];
  function t(input, lang=language){
    if(lang==='ru'||typeof input!=='string'||!input.trim())return input;
    const k=key(input), lead=input.match(/^\s*/)[0], tail=input.match(/\s*$/)[0];
    const direct=dict.get(k)?.[lang]; if(direct!==undefined)return lead+direct+tail;
    for(const [re,fn] of patterns){const m=k.match(re);if(m)return lead+fn(m)[lang==='uk'?0:1]+tail;}
    for(const prefix of prefixes)if(k.startsWith(prefix+' ')){
      const translated=dict.get(prefix)?.[lang]; if(translated)return lead+translated+' '+(prefix==='Слышу:'?input.trim().slice(prefix.length).trim():t(k.slice(prefix.length).trim(),lang))+tail;
    }
    return input;
  }
  const textMeta=new WeakMap(),attrMeta=new WeakMap();
  const ATTRS=['title','aria-label','placeholder','alt'];
  const RAW='script,style,textarea[readonly],.bubble,[data-zk-raw],#memoryReviewText,.zk-insight-title,.zk-insight-text,.zk-insight-uncertainty,.zk-insight-reflection,#vdebug';
  const excluded=e=>!e||!!e.closest(RAW);
  function handleText(n){
    if(n.nodeType!==3||excluded(n.parentElement)||!n.nodeValue?.trim())return;
    const old=textMeta.get(n), current=n.nodeValue;
    const source=old&&current===old.rendered?old.source:current;
    const rendered=t(source);
    textMeta.set(n,{source,rendered});
    if(current!==rendered)n.nodeValue=rendered;
  }
  function handleAttrs(el){
    if(excluded(el))return;
    let records=attrMeta.get(el);if(!records){records={};attrMeta.set(el,records);}
    for(const a of ATTRS)if(el.hasAttribute(a)){
      const current=el.getAttribute(a),old=records[a],source=old&&current===old.rendered?old.source:current;
      const rendered=t(source);records[a]={source,rendered};
      if(current!==rendered)el.setAttribute(a,rendered);
    }
  }
  function visit(root){
    if(!root)return;
    if(root.nodeType===3){handleText(root);return;}
    if(root.nodeType!==1&&root.nodeType!==9)return;
    if(root.nodeType===1&&excluded(root))return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
      acceptNode(node){return node.nodeType===1&&excluded(node)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}
    });
    if(root.nodeType===1)handleAttrs(root);
    let n;while((n=walker.nextNode()))n.nodeType===3?handleText(n):handleAttrs(n);
  }
  function syncButtons(){document.querySelectorAll('[data-zk-lang]').forEach(b=>{
    const active=b.dataset.zkLang===language;
    b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
  });}
  const locale=()=>({ru:'ru-RU',uk:'uk-UA',en:'en-GB'})[language];
  function refresh(){document.documentElement.lang=language;visit(document.body);syncButtons();document.title=t('ЗЕРКАЛО — цифровой спутник жизни');}
  function setLanguage(next){
    if(!LANGS.includes(next))return;
    language=next;try{localStorage.setItem(KEY,next);}catch(_){}
    refresh();
    document.dispatchEvent(new CustomEvent('zerkalo:language',{detail:{language:next}}));
    refresh();
  }
  function sourceText(el){
    if(!el)return '';
    const nodes=[...el.childNodes];return nodes.map(n=>n.nodeType===3?((textMeta.get(n)?.rendered===n.nodeValue?textMeta.get(n).source:n.nodeValue)):n.textContent).join('');
  }
  window.ZerkaloI18n=Object.freeze({t,lang:()=>language,locale,setLanguage,sourceText,refresh});
  // Translate system prompts only, leaving the prompt default (which can contain a person's notes) untouched.
  for(const method of ['alert','confirm','prompt']){
    const original=window[method].bind(window);
    window[method]=(message,...rest)=>original(t(message),...rest);
  }
  document.documentElement.lang=language;
  document.addEventListener('click',event=>{const b=event.target.closest?.('[data-zk-lang]');if(b)setLanguage(b.dataset.zkLang);});
  const observer=new MutationObserver(mutations=>{
    for(const m of mutations){
      if(m.type==='characterData')handleText(m.target);
      else if(m.type==='attributes')handleAttrs(m.target);
      else for(const node of m.addedNodes)visit(node);
    }
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh,{once:true});else refresh();
})();

