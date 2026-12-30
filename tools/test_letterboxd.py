import io
import unittest
import zipfile

from letterboxd import extract


class DiaryTest(unittest.TestCase):
    def test_dates_and_public_fields(self):
        archive = io.BytesIO()
        with zipfile.ZipFile(archive, "w") as z:
            z.writestr("profile.csv", "private")
            z.writestr("deleted/diary.csv", "private")
            z.writestr("diary.csv", (
                "\ufeffDate,Watched Date,Name,Year,Rating,Tags,Letterboxd URI\n"
                "2027-01-01,2026-12-31,电影,2025,4.5,private,private\n"
                "2026-01-01,2025-12-31,old,2025,3,private,private\n"
                '2026-01-02,2026-01-01,"A, B",2026,,private,private\n'
            ))
        self.assertEqual(extract(archive, 2026), [
            {"title": "A, B", "year": 2026, "date": "01.01", "rating": None},
            {"title": "电影", "year": 2025, "date": "12.31", "rating": 4.5},
        ])


if __name__ == "__main__":
    unittest.main()
