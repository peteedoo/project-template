---
name: aosp-files
description: Check the source and destination of same-named files in AOSP Downloads, recover from search history, and stop before a copy conflict.
keywords: [aosp, documentsui, downloads, duplicate filenames, search history, copy conflict]
platform: android
app_package: com.android.documentsui
---

# Check a file before copying it

Use this in standalone Files. Stop if another app is asking you to pick a file, save a document or grant folder access.

1. Open Files and read the screen. From Downloads, open the exact source folder. Match the breadcrumb and the full filename, including its extension. The heading "Files in Downloads" can remain inside a subfolder. Note the displayed size as a cross-check, never as proof of identity.
2. For a known path, browse directly. If asked to check for other copies, tap the Search icon by its accessibility description. A compact snapshot can label this icon as text. Enter the full name and submit. Search from a subfolder can include sibling folders. Count visible file rows only, excluding the query itself and history. Do not choose a result by position.
3. Use the toolbar Back button by description to close search. Read the breadcrumb again and go up one level if needed. If a history row with "Delete search history" remains under a normal toolbar, reopen Search and tap its toolbar Back button once. Do not clear history. Stop if the directory list does not return.
4. Open the exact destination from its verified parent. If the same name exists, report the paths and ask whether to skip or use a different name. Never overwrite, rename or delete during this check. An incomplete or filtered list cannot prove a name is free.
