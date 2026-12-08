CREATE TABLE staff_account (
    username VARCHAR(64) NOT NULL PRIMARY KEY,
    role VARCHAR(8) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    CONSTRAINT chk_staff_account_username CHECK (
        REGEXP_LIKE(username, '^[a-z0-9]', 'c')
        AND NOT REGEXP_LIKE(username, '[^a-z0-9._-]', 'c')
    ),
    CONSTRAINT chk_staff_account_role CHECK (role IN ('EMPLOYEE', 'OWNER'))
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
