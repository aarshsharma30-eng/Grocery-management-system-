from datetime import datetime
from decimal import Decimal


def insert_order(connection, order):
    cursor = connection.cursor()
    try:
        order_query = "INSERT INTO orders (customer_name, total, datetime) VALUES (%s, %s, %s)"
        order_data = (order['customer_name'], order['grand_total'], datetime.now())
        cursor.execute(order_query, order_data)
        order_id = cursor.lastrowid

        order_details_query = ("INSERT INTO order_details "
                               "(order_id, product_id, quantity, total_price) "
                               "VALUES (%s, %s, %s, %s)")

        order_details_data = []
        for record in order['order_details']:
            order_details_data.append([
                order_id,
                int(record['product_id']),
                float(record['quantity']),
                float(record['total_price'])
            ])

        if order_details_data:
            cursor.executemany(order_details_query, order_details_data)

        connection.commit()
        return order_id
    except Exception as e:
        connection.rollback()
        raise e
    finally:
        cursor.close()


def get_order_details(connection, order_id):
    cursor = connection.cursor()
    query = ("SELECT od.order_id, od.quantity, od.total_price, p.name "
             "FROM order_details od "
             "LEFT JOIN products p ON od.product_id = p.product_id "
             "WHERE od.order_id = %s")
    cursor.execute(query, (order_id,))
    records = []
    for (oid, quantity, total_price, product_name) in cursor:
        records.append({
            'order_id': oid,
            'quantity': float(quantity),                    
            'total_price': float(total_price),              
            'product_name': product_name
        })
    cursor.close()
    return records


def get_all_orders(connection):
    cursor = connection.cursor()
    query = "SELECT order_id, customer_name, total, datetime FROM orders"
    cursor.execute(query)
    orders = []
    for (order_id, customer_name, total, dt) in cursor.fetchall():
        orders.append({
            'order_id': order_id,
            'customer_name': customer_name,
            'total': float(total),                         
            'datetime': dt.strftime('%Y-%m-%d %H:%M:%S')   
        })
    cursor.close()
    for order in orders:
        order['order_details'] = get_order_details(connection, order['order_id'])
    return orders