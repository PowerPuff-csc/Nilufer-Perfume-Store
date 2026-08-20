<?php

return [

    'default_currency' => env('DEFAULT_CURRENCY', 'USD'),

    'default_locale' => env('DEFAULT_LOCALE', 'en'),

    'supported_locales' => array_filter(array_map(
        trim(...),
        explode(',', env('SUPPORTED_LOCALES', 'en,ar,fr'))
    )),

    'allow_negative_stock' => filter_var(
        env('ALLOW_NEGATIVE_STOCK', false),
        FILTER_VALIDATE_BOOL
    ),

    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    'staff_roles' => [
        'owner',
        'admin',
        'accountant',
        'inventory_manager',
        'sales_staff',
    ],

    'owner_role' => 'owner',

    'customer_role' => 'customer',

    'default_product_palette' => ['#F7F1EA', '#C8B39A', '#7B594E', '#6D3A3C'],

    'lebanon_regions' => [
        'Beirut' => ['Beirut', 'Achrafieh', 'Hamra', 'Verdun', 'Ras Beirut'],
        'Mount Lebanon' => ['Baabda', 'Jounieh', 'Broummana', 'Aley', 'Metn'],
        'North' => ['Tripoli', 'Batroun', 'Bcharre', 'Koura', 'Zgharta'],
        'South' => ['Sidon', 'Tyre', 'Jezzine'],
        'Bekaa' => ['Zahle', 'Chtaura', 'Baalbek'],
        'Nabatieh' => ['Nabatieh', 'Hasbaya', 'Marjeyoun'],
        'Akkar' => ['Halba', 'Qoubaiyat'],
        'Baalbek-Hermel' => ['Baalbek', 'Hermel'],
    ],

];
