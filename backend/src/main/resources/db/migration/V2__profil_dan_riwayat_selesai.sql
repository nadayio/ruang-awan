-- Nilai awal diberikan juga untuk akun yang sudah dibuat di versi backend pertama.
alter table pengguna
    add column tema varchar(16) not null default 'peach' check (tema in ('peach', 'mint', 'lavender', 'malam')),
    add column avatar varchar(16) not null default 'awan' check (avatar in ('awan', 'persik', 'mint', 'lavender')),
    add column foto varchar(240000),
    add column suara_aktif boolean not null default true,
    add column volume_suara integer not null default 55 check (volume_suara between 0 and 100);

-- Tidak ada FK ke tugas: pencapaian tetap ada setelah tugas dihapus.
create table riwayat_selesai (
    tugas_id bigint primary key,
    pengguna_id bigint not null references pengguna(id) on delete cascade,
    pertama_selesai_pada timestamptz not null
);

create index riwayat_milik_pengguna on riwayat_selesai (pengguna_id, pertama_selesai_pada);

-- Pertahankan pencapaian yang masih tercatat sebelum migration ini.
insert into riwayat_selesai (tugas_id, pengguna_id, pertama_selesai_pada)
select id, pengguna_id, selesai_pada from tugas where selesai;
