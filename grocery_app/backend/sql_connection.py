import datetime
import mysql.connector

def get_sql_connection():
    print("Opening MySQL connection")
    connection = mysql.connector.connect(
        host="localhost",
        user="username",
        password="password",
        database="grocery"
    )
    return connection

if __name__ == "__main__":
    conn = get_sql_connection()
    
    if conn:
        print(" Database connection is working!")
        conn.close()
    else:
        print(" Database connection is NOT working")
