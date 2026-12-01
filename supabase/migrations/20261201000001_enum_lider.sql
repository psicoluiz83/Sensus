-- Sensus | Migração 0002a: novo papel LIDER (precisa rodar fora da transação da 0002b)
alter type sensus.papel_usuario add value if not exists 'LIDER';
