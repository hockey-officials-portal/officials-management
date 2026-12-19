# 競技役員管理ポータル Ver.3.2 — Supabase連携試験版

公開先: https://hockey-officials-portal.github.io/officials-management/
Supabase: https://csnrvuxashsdzlqlwava.supabase.co
ブラウザーで利用する公開可能なキーのみ設定済み。秘密鍵・DBパスワードは不要です。

## 初回設定（新規の試験用プロジェクトを前提）
1. Supabase Dashboard > 対象プロジェクト > SQL Editor > New query を開き、別添 setup.sql の全てを貼り付けて Run。エラーならその表示を確認し、先へ進まない。
2. Authentication > Users > Add user > Create new user で、管理者本人のメールアドレスと強いパスワードを登録（確認済みユーザーとして作成）。Supabase管理用アカウントとアプリ用ログインは別物。
3. SQL Editor の別クエリで以下を実行。メール文字列を手順2の実際のメールに置換する。1件登録されたことを確認する。
```sql
insert into hockey_private.accounts(user_id,role)
select id,'admin' from auth.users
where lower(email)=lower('ADMIN_EMAIL@example.com')
on conflict(user_id) do update set role='admin',official_id=null,active=true;
select a.role,u.email from hockey_private.accounts a join auth.users u on u.id=a.user_id;
```
4. Authentication の設定でアプリの自由登録（Allow new users to sign up）・匿名ログインを無効にする。Email/Password は有効。Site URL は公開先URLに設定する。hockey_private スキーマを Data API の Exposed schemas に追加しない。
5. ZIPを解凍し、以前のGitHubリポジトリに全ファイルを上書き。setup.sql は Supabase の SQL Editor 用でありリポジトリへのアップロードは不要。index.html はコードを一体化している。
6. https://hockey-officials-portal.github.io/officials-management/?v=32 を開き、登録した管理者でログイン。クラウド取得済みと表示されることを確認。空のDBでは「架空データを登録」ボタンが表示されるので押してクラウド保存済みを待つ。
7. 架空データで試す場合は、Authentication > Users で別々の UM、審判部長、アンパイアA、アンパイアBのログインを作る（自分が管理できるテスト用メール・パスワードを使用）。以下のSQLのメールを作ったユーザーのものに置換して実行。初回架空データでは u1=A、u2=B、um1=UM甲。実際の利用者にはマスターの「役員ID」で紐付ける。
```sql
insert into hockey_private.accounts(user_id,role,official_id)
select u.id,x.role,x.oid
from auth.users u
join (values
 ('CHIEF_EMAIL@example.com','chief',null::text),
 ('UM_EMAIL@example.com','um','um1'),
 ('UMP_A_EMAIL@example.com','umpire','u1'),
 ('UMP_B_EMAIL@example.com','umpire','u2')
) x(email,role,oid) on lower(u.email)=lower(x.email)
on conflict(user_id) do update set role=excluded.role,official_id=excluded.official_id,active=true;
select a.role,a.official_id,u.email from hockey_private.accounts a join auth.users u on u.id=a.user_id order by a.role;
```
個別ユーザーを追加する際は同様の SQL を利用。ユーザーがアプリのロールを自分で変更することはできない。管理者・審判部長は official_id は空欄で可。UM/UMPは活動中で区分が一致したマスターIDが必要。

## 必須テスト（架空データのみ）
- ログアウト状態でページが見えず、ログイン未紐付けユーザーも取得できない。
- UMP A が大会前の課題・目標を登録。「クラウド保存済み」を確認。
- 別端末で UM甲 がログイン、同じ大会・Aを選び大会総合評価に反映される。UMP B の画面に A の目標が表示されない。
- 管理者がマスター、参加アンパイア/担当UM、アポイント、ユニフォームを登録。UMは担当試合の評価を入力可能。
- UM がアポイントからゲーム評価を作成、メモと8項目×2人の評価・総合評価を入力し提出。
- 審判部長が承認し本人へ公開。UMP A と B はそれぞれ本人の評価だけ閲覧、内部メモ・相手の評価は取得されない。
- 大会総合評価80点以上の公開後は昇格管理へ抽出。未公開評価は本人に表示されない。
- 同じレコードを2端末で変更し、遅い方にバージョン競合が表示されることを確認（上書きしない）。
- ブラウザーの開発者ツールで、未ログイン状態で RPC の呼出しが拒否されること、アンパイア権限で他人の評価や変更が拒否されることを確認する。
- 保存時は毎回画面上部の「クラウド保存済み」を確認する。別端末で反映するには「最新データを取得」（未登録の入力は破棄される）を押す。

## 実装・制約
- 既存画面を活用するため、データは private schema の records に種類・ID単位のJSONとして保存（マスター等の論理レコード）。内部メモは別の game_memos、ログイン紐付け accounts、操作監査 audit。公開APIは認証と権限検証を通る2つのRPCのみ。直接テーブルアクセスはRLSとGRANTで拒否。全操作を監査用に記録する。
- UMPに返す試合報告は自身の公開済み点数・所見のみ（相手の点数、内部メモはサーバー側で除外）。大会評価の提出状態のみロック用に返す場合がある。UMは割当て・活動分析用に全試合/マスターを参照できるが、他のUMの内部メモ・試合評価の取得・変更は不可。担当大会・対象者に限定して大会評価を作成できる。
- 大会マスターの参加アンパイア・担当UMを先に登録すると、アポイント前にも課題・目標を入力できる。公開済み試合がある場合も参加と判定する。
- 評価提出済みデータは審判部長の差戻し後に再編集。UMの観察メモは別保管。管理者は試合マスター管理、審判部長は承認・公開と昇格管理。
- 端末の評価データ・セッショントークンは永続ストレージに書かない。ページ再読み込みで再ログイン。オフライン保存・操作、メール配信・パスワード再設定画面は未実装。保存失敗時は画面を閉じず再試行。ネット障害で未保存のまま閉じると失われる。
- ローカルVer.2.5のデータは自動移行しない。先に旧版で全システムJSONを保管。本人確認・権限を保つため、クラウド版の無条件復元・単独試合評価作成は無効。移行は別途実施。
- 権限のある評価データのCSV/JSON出力は維持。ダウンロードしたファイルの管理に注意。実運用前にはサーバー側権限テスト、バックアップ・復元、同時操作、アカウント停止・パスワード管理を確認する。
- 連携コードは模擬レスポンスで確認済み。SQLは実プロジェクト未実行・実機未検証。実データ登録は上記確認の後とする。

## Ver.3.1 更新内容
- 既存のSupabase環境へのSQL再実行は不要。GitHubリポジトリの全ファイルを更新し、?v=32 で開く。
- UM・管理者の「試合入力」メニューは試合一覧へ。UMは自身が担当UMとして登録されている対象大会の試合のみ表示。管理者は全試合を表示。
- 公開済み・役員設定済みの場合は新規入力または再開できる。登録済みで未提出なら試合後評価にも直接移動可能。提出・承認・公開済みは編集不可。差戻し後に再開可。
- 対象大会を切り替えると、誤入力を防ぐため試合入力・試合後評価から一覧に戻る。既存データ、承認、アカウント、権限は変更しない。

## Ver.3.2 アポイントメントシート
- 添付様式を参考にA4横・日付と会場別・1ページ最大4試合の印刷用シートを追加。「アポイント」→「印刷 / PDF」から日程・会場を選択。確定公開済みが初期対象、仮登録を含める場合はチェックすると案表記。
- ユニフォームはチーム左右に4部位の名称・カラー背景を表示。対応する一般的な色名・16進カラーのみ着色し、不明な色名は文字を保持。ジャッジS/T、UMP1/2、RU/SU、VUを表示。担当UMが複数の場合は試合別にも明示。
- PM・UM・TD、主催者名は印刷用設定として編集可（DB保存なし）。ふりがな・主催団体のロゴ・署名は新規登録しないため、未登録部分は空欄。大会カテゴリを種別に利用（試合の個別カテゴリがあれば優先）。
- PDF保存はブラウザーの印刷機能を使用。用紙A4横、倍率100%、背景グラフィック有効・ヘッダー／フッター無効を推奨。通常の試合評価印刷は従来形式。Supabase再設定不要。
