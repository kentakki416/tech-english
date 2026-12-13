-- CDC の対象から外した memos の view を消す（migration コマンドは views/ から消えた view を自動では消さない）
DROP VIEW IF EXISTS v_memos;
