"""
Django NPDateTime - Nepali Date Field and Picker for Django
"""

import os

from setuptools import find_packages, setup

# Read the contents of README file
this_directory = os.path.abspath(os.path.dirname(__file__))
with open(os.path.join(this_directory, "README.md"), encoding="utf-8") as f:
    long_description = f.read()

setup(
    name="django-npdt",
    version="0.2.11-beta",
    description="Nepali Date Field and Date Picker Widget for Django",
    long_description=long_description,
    long_description_content_type="text/markdown",
    author="Amrit Giri",
    author_email="amritgiri.dev@gmail.com",
    url="https://github.com/4mritGiri/npdatetime",
    packages=find_packages(),
    include_package_data=True,
    install_requires=[
        "Django>=3.2",
        "npdatetime>=0.1.0",
    ],
    classifiers=[
        "Development Status :: 4 - Beta",
        "Environment :: Web Environment",
        "Framework :: Django",
        "Framework :: Django :: 3.2",
        "Framework :: Django :: 4.0",
        "Framework :: Django :: 4.1",
        "Framework :: Django :: 4.2",
        "Framework :: Django :: 5.0",
        "Framework :: Django :: 5.1",
        "Framework :: Django :: 5.2",
        "Framework :: Django :: 6.0",
        "Framework :: Django :: 6.1",
        "Intended Audience :: Developers",
        "License :: OSI Approved :: MIT License",
        "Operating System :: OS Independent",
        "Programming Language :: Python",
        "Programming Language :: Python :: 3",
        "Programming Language :: Python :: 3.9",
        "Programming Language :: Python :: 3.10",
        "Programming Language :: Python :: 3.11",
        "Programming Language :: Python :: 3.12",
        "Programming Language :: Python :: 3.13",
        "Programming Language :: Python :: 3.14",
        "Programming Language :: Python :: 3.15",
        "Topic :: Software Development :: Libraries :: Python Modules",
    ],
    python_requires=">=3.9",
    keywords="django nepali bikram sambat date picker calendar",
    project_urls={
        "Bug Reports": "https://github.com/4mritGiri/npdatetime/issues",
        "Source": "https://github.com/4mritGiri/npdatetime",
        "Documentation": "https://github.com/4mritGiri/npdatetime/tree/main/bindings/django",
    },
)
