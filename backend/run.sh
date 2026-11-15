#!/bin/bash
javac -cp "lib/*" -d out $(find src -name "*.java") && java -cp "out:lib/*" Main
