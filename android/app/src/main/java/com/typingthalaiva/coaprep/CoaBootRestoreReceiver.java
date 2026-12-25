package com.typingthalaiva.coaprep;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.UserManager;
import com.capacitorjs.plugins.localnotifications.LocalNotification;
import com.capacitorjs.plugins.localnotifications.LocalNotificationManager;
import com.capacitorjs.plugins.localnotifications.LocalNotificationSchedule;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import com.getcapacitor.CapConfig;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;

/**
 * Quiet-hours-safe replacement for Capacitor's LocalNotificationRestoreReceiver.
 *
 * Unlike the plugin default (which bursts missed alarms 15s after reboot even at
 * 2 AM during quiet hours), this receiver:
 *   1. Drops already-missed past notifications instead of firing a post-boot burst.
 *   2. Shifts any future notification that lands inside quiet hours (default 21:00–07:00,
 *      overridable via extra.quietStartHour / extra.quietEndHour) to quietEndHour:00.
 *   3. Forces isExactNotification = false (zero SCHEDULE_EXACT_ALARM usage).
 *   4. Skips cancelled or already-triggered one-shot entries.
 */
public class CoaBootRestoreReceiver extends BroadcastReceiver {

    static boolean isHourInQuietHours(int hour, int quietStart, int quietEnd) {
        int h = ((hour % 24) + 24) % 24;
        int s = ((quietStart % 24) + 24) % 24;
        int e = ((quietEnd % 24) + 24) % 24;
        if (s == e) return false;
        if (s < e) return h >= s && h < e;
        return h >= s || h < e;
    }

    static Date shiftOutOfQuietHours(Date target, int quietStart, int quietEnd) {
        Calendar cal = Calendar.getInstance();
        cal.setTime(target);
        if (!isHourInQuietHours(cal.get(Calendar.HOUR_OF_DAY), quietStart, quietEnd)) {
            return target;
        }
        int safeEnd = ((quietEnd % 24) + 24) % 24;
        if (isHourInQuietHours(safeEnd, quietStart, quietEnd)) {
            safeEnd = 10;
        }
        int curHour = cal.get(Calendar.HOUR_OF_DAY);
        // Overnight window (e.g., 21 -> 07): evening hours advance to next morning
        if (quietStart > quietEnd && curHour >= quietStart) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }
        cal.set(Calendar.HOUR_OF_DAY, safeEnd);
        cal.set(Calendar.MINUTE, 0);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        return cal.getTime();
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        UserManager um = context.getSystemService(UserManager.class);
        if (um == null || !um.isUserUnlocked()) return;

        NotificationStorage storage = new NotificationStorage(context);
        List<String> ids = storage.getSavedNotificationIds();
        ArrayList<LocalNotification> toRestore = new ArrayList<>();
        ArrayList<LocalNotification> updated = new ArrayList<>();
        Date now = new Date();

        for (String id : ids) {
            LocalNotification notification = storage.getSavedNotification(id);
            if (notification == null) continue;

            LocalNotificationSchedule schedule = notification.getSchedule();
            if (schedule != null) {
                if (schedule.isPerpetual() && notification.getCancelled()) {
                    storage.deleteNotification(id);
                    continue;
                }
                if (!schedule.isPerpetual() && notification.isTriggered()) {
                    if (notification.getCancelled()) storage.deleteNotification(id);
                    continue;
                }
                Date at = schedule.getAt();
                if (at != null) {
                    if (at.before(now)) {
                        // Drop missed-while-off alerts instead of firing a noisy post-boot burst
                        storage.deleteNotification(id);
                        continue;
                    }
                    int quietStart = 21;
                    int quietEnd = 7;
                    Object rawExtra = notification.getExtra();
                    if (rawExtra instanceof JSONObject) {
                        JSONObject extra = (JSONObject) rawExtra;
                        quietStart = extra.optInt("quietStartHour", 21);
                        quietEnd = extra.optInt("quietEndHour", 7);
                    }
                    Date adjusted = shiftOutOfQuietHours(at, quietStart, quietEnd);
                    if (adjusted.getTime() != at.getTime()) {
                        schedule.setAt(adjusted);
                        notification.setSchedule(schedule);
                        updated.add(notification);
                    }
                }
            }

            // Always remain inexact on Android 12–16 (no SCHEDULE_EXACT_ALARM)
            notification.setExactNotification(false);
            toRestore.add(notification);
        }

        if (!updated.isEmpty()) {
            storage.appendNotifications(updated);
        }

        if (!toRestore.isEmpty()) {
            CapConfig config = CapConfig.loadDefault(context);
            LocalNotificationManager manager = new LocalNotificationManager(storage, null, context, config);
            manager.schedule(null, toRestore);
        }
    }
}
