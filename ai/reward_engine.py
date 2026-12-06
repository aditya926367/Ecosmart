
# ai/reward_engine.py

POINTS_PER_SCAN = 10

DAILY_GOAL = 200

BADGE_THRESHOLDS = [
    {
        "key": "bronze",
        "title": "Bronze Recycler",
        "points": 50
    },
    {
        "key": "silver",
        "title": "Silver Recycler",
        "points": 150
    },
    {
        "key": "gold",
        "title": "Gold Recycler",
        "points": 300
    },
    {
        "key": "eco_master",
        "title": "Eco Master",
        "points": 1000
    }
]


def calculate_points(waste_type=None):
    """
    Preserve existing EcoSmart reward policy.
    Every successful classification earns 10 points.
    """

    return POINTS_PER_SCAN


def get_eligible_badges(total_points):
    """
    Return all badge keys for which the user
    has reached the required points threshold.
    """

    total_points = max(0, int(total_points or 0))

    return [
        badge["key"]
        for badge in BADGE_THRESHOLDS
        if total_points >= badge["points"]
    ]


def get_new_badges(total_points, existing_badges=None):
    """
    Return eligible badges that have not
    already been awarded.
    """

    existing_badges = existing_badges or []

    eligible_badges = get_eligible_badges(
        total_points
    )

    return [
        badge
        for badge in eligible_badges
        if badge not in existing_badges
    ]


def get_badge_status(total_points, existing_badges=None):
    """
    Return badge collection and actual award status.
    """

    existing_badges = existing_badges or []

    return [
        {
            "key": badge["key"],
            "title": badge["title"],
            "required": badge["points"],
            "awarded": badge["key"] in existing_badges,
            "remaining": max(
                0,
                badge["points"] - total_points
            )
        }
        for badge in BADGE_THRESHOLDS
    ]


def calculate_daily_progress(scan_count):
    """
    Calculate daily goal progress.
    """

    daily_points = max(
        0,
        int(scan_count)
    ) * POINTS_PER_SCAN

    percent = min(
        100,
        int((daily_points / DAILY_GOAL) * 100)
    )

    return {
        "dailyPoints": daily_points,
        "dailyGoal": DAILY_GOAL,
        "percent": percent
    }
