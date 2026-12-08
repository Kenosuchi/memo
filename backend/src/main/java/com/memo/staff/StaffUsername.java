package com.memo.staff;

import java.util.Locale;

public final class StaffUsername {
    private StaffUsername() {
    }

    public static String canonicalize(String supplied) {
        return supplied.strip().toLowerCase(Locale.ROOT);
    }
}
