package com.androidtextaddmanager;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import android.app.PendingIntent;
import android.net.Uri;

/**
 * Add Widget - Todoist/TickTick Style
 * Provides quick add functionality from home screen
 */
public class AddWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_add);

        // Create intent to open app with add functionality
        Intent addIntent = new Intent(context, MainActivity.class);
        addIntent.setAction(Intent.ACTION_MAIN);
        addIntent.addCategory(Intent.CATEGORY_LAUNCHER);
        addIntent.putExtra("screen", "add");
        addIntent.setData(Uri.parse("textaddmanager://add"));
        
        PendingIntent addPendingIntent = PendingIntent.getActivity(
            context, 
            1, 
            addIntent, 
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        views.setOnClickPendingIntent(R.id.add_widget_button, addPendingIntent);

        // Quick action buttons
        Intent todayIntent = new Intent(context, MainActivity.class);
        todayIntent.setAction(Intent.ACTION_MAIN);
        todayIntent.putExtra("screen", "today");
        todayIntent.setData(Uri.parse("textaddmanager://today"));
        
        PendingIntent todayPendingIntent = PendingIntent.getActivity(
            context, 
            2, 
            todayIntent, 
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        views.setOnClickPendingIntent(R.id.today_button, todayPendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    @Override
    public void onEnabled(Context context) {
        // Called when first widget is created
    }

    @Override
    public void onDisabled(Context context) {
        // Called when last widget is removed
    }
}
