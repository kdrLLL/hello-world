/* =====================================================
   HELLO WORLD — 사이트 설정
   README.md의 「Supabase 연결」 단계를 마친 뒤 아래 두 값을 채우세요.
   비워 두면 '로컬 모드'로 동작합니다 (관리자 수정이 이 브라우저에만 저장되고,
   content.json으로 내보내 GitHub에 올려야 모두에게 반영됩니다).
===================================================== */
window.HW_CONFIG = {
  /* Supabase → Project Settings → API 의 Project URL  (예: https://abcdxyz.supabase.co) */
  supabaseUrl: 'https://bwrmjqlqoqpsaiglnxqs.supabase.co',

  /* Supabase → Project Settings → API 의 anon public 키 (공개되어도 되는 키입니다. service_role 키는 절대 넣지 마세요) */
  supabaseAnonKey: 'sb_publishable_L4vsRrD-hXnblbNfSVhj4Q_vhsAX_nN',

  /* 로컬 모드(위 두 값이 비어 있을 때)에서만 쓰는 관리자 비밀번호.
     로컬 모드는 보안 기능이 아닙니다 — 실제 운영은 Supabase 관리자 계정을 쓰세요. */
  localAdminPassword: 'admin1234',

  /* 이미지·mp3를 저장할 Supabase Storage 버킷 이름 (setup.sql과 같아야 함) */
  mediaBucket: 'hw-media',

  /* 추방(일시) 기본 시간(분) */
  kickMinutes: 10
};
