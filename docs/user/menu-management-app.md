# Menu Management app { #menu_management_app }

The **Menu Management** app sets the order of the apps in your DHIS2 menu and which of them are **Top apps**. Drag apps to reorder them or to move them between the two groups, then click **Save** to save the result for your user account.

This page explains which apps the app lists, how to change the order and the number of Top apps, and where the changes appear. The app is available in DHIS2 v41 and later. v41 has no Top apps, see [In v41](#menu_management_app_in_v41).

![The Menu Management app. Under the heading Menu Management, the Top apps group shows app icons in a grid, starting with Dashboard, Maps, and Data Visualizer, and the All other apps group shows the remaining apps in a list](resources/images/menu-management-app-order.png)

## What the app shows { #menu_management_app_overview }

The app opens with the heading **Menu Management**. Under it are two groups, with one entry for each app that you can open, in your current order:

-   **Top apps** is a grid. These are the apps that the command palette shows first. By default, the group holds the first eight apps.
-   **All other apps** is a list with the rest of your apps.

The groups include the **Menu Management** app itself, and apps that an administrator installed in the **App Management** app, such as custom apps.

Keep these points in mind:

-   The order belongs to your user account. When you change the order, no other user sees a change. The app cannot set one default order for all users.
-   The apps are not sorted alphabetically. The order that you see is the order that you set, or the default order of your instance if you have not changed it.
-   If you have changed the order, an app that is installed later appears at the end of **All other apps**. DHIS2 does not move new apps into your order, so drag the app to where you want it.
-   Your changes stay in the app until you save them. Click **Discard changes** to go back to the order and the number of Top apps that you last saved.
-   **Top apps** holds at least one and at most 24 apps, which is the most that the command palette shows. The last app in the group cannot be moved out, and when the group is full, no app can be moved in until you move another app out.

## Change the order of your apps { #menu_management_app_reorder }

Before you start, make sure that one of your user roles has the **Menu Management app** authority. An administrator sets user roles in the **Users** app. Users with all authorities, or with the **App Management app** authority, can also open the app.

1. Open the **Menu Management** app. To find it, open the command palette and search for **Menu Management** (see [Command palette](#command_palette)).
2. Find the app that you want to move.
3. Drag the app to a new position, in its group or in the other one, and drop it. The other apps move to make room for it.
4. Repeat steps 2 and 3 for every app that you want to move. The toolbar with **Discard changes** and **Save** appears when you have unsaved changes.
5. Click **Save**, and check that the message **Apps menu saved.** appears.
6. Refresh your browser page to see the changes in the header bar (v41) or the command palette (v42 and later).

You can also move an app with the keyboard: press **Space** or **Enter** to pick it up, move it with the arrow keys, and press **Space** or **Enter** again to drop it. In v42 and later, you can also double-click an app to move it to the other group.

## Change the number of Top apps { #menu_management_app_top_apps_count }

The apps in the **Top apps** group are the apps that the command palette shows in its **Top apps** grid. To change how many apps it shows, move apps between the two groups. The number can be from 1 to 24, or all your apps if you have fewer.

1. Open the **Menu Management** app.
2. Drag an app from **All other apps** into **Top apps** to make the group larger, or drag an app from **Top apps** into **All other apps** to make it smaller.
3. Click **Save**.
4. Refresh your browser page to see the new number of Top apps in the command palette.

An app that changes group goes to the edge between the groups: the last place in **Top apps**, or the first place in **All other apps**. If you drag it, you can drop it at another place in the new group. If you also change the order, **Save** saves both the order and the number of Top apps.

## In v41 { #menu_management_app_in_v41 }

In v41, the app shows all your apps in one grid, **Your apps**. You drag apps to change their order, and click **Save** or **Discard changes** as described in [Change the order of your apps](#menu_management_app_reorder). There are no **Top apps** and **All other apps** groups, so you cannot change the number of Top apps. That is available from v42, where the command palette shows Top apps.

![The Menu Management app in v41. Under the heading Menu Management, the Your apps group shows all app icons in one grid, starting with Dashboard, Maps, and Data Visualizer](resources/images/menu-management-app-v41.png)

## Where the new order appears { #menu_management_app_where }

The order that you set decides which apps the header bar shows first.

#### v41 { #menu_management_app_v41 }

In v41, the order of the apps in the apps menu of the header bar follows the order in the Menu Management app.

#### v42 and later { #menu_management_app_v42_and_later }

From v42, the command palette shows the apps from **Top apps** as a grid. By default, the grid holds the first eight apps in your order. You set a different number in the Menu Management app, see [Change the number of Top apps](#menu_management_app_top_apps_count). To see the other apps, choose **Browse apps**, which appears only if you have more apps than the number of Top apps. For more about the command palette, see [Command palette](#command_palette).

![The command palette open over the Menu Management app, with the apps from the Top apps group in the user's order shown under Top apps](resources/images/menu-management-app-top-apps.png)

To keep the apps that you use most in the **Top apps** grid, move them into **Top apps** and save.

## Troubleshooting { #menu_management_app_troubleshooting }

Table: Problems with the Menu Management app

| Problem                                                                                                | Cause                                                                                                                                                          | Solution                                                                                                          |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| The header bar or the command palette does not show your changes after you saved.                      | They read your saved order and number of Top apps when the page loads.                                                                                         | Refresh your browser page.                                                                                        |
| The message **Something went wrong whilst loading your apps** appears with an error text under it.     | The app could not load the list of apps from the server.                                                                                                       | Read the error text, check your connection, and refresh the page. If the error stays, contact your administrator. |
| The message **Failed to save apps menu**, followed by an error text, appears after you click **Save**. | The server did not save your changes.                                                                                                                          | Click **Save** again. If the error stays, contact your administrator.                                             |
| An app that you expect is not in the list.                                                             | The list shows only the apps that your user account can open. Each app needs its own authority in one of your user roles, for example **Menu Management app**. | Ask an administrator to add the authority for the app to your user role in the **Users** app.                     |

## Related topics { #menu_management_app_related }

-   [Command palette](#command_palette)
-   [Users](#users_app)
