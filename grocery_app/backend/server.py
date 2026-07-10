from flask import Flask, request, jsonify
from flask_cors import CORS
import json
from sql_connection import get_sql_connection
import products_dao
import orders_dao
import uom_dao

app = Flask(__name__)
CORS(app)


def get_connection():
    """Returns a fresh DB connection for each request to avoid timeout issues."""
    return get_sql_connection()


@app.route('/getProducts', methods=['GET'])
def get_products():
    connection = get_connection()
    try:
        response = products_dao.get_all_products(connection)
        return jsonify(response)
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        connection.close()


@app.route('/getUOMs', methods=['GET'])
def get_uoms():
    connection = get_connection()
    try:
        response = uom_dao.get_uoms(connection)
        return jsonify(response)
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        connection.close()


@app.route('/getAllOrders', methods=['GET'])
def get_all_orders():
    connection = get_connection()
    try:
        response = orders_dao.get_all_orders(connection)
        return jsonify(response)
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        connection.close()


@app.route('/insertProduct', methods=['POST'])
def insert_product():
    connection = get_connection()
    try:
        request_payload = {
            'product_name': request.form.get('name'),
            'uom_id': request.form.get('uom_id'),
            'price_per_unit': request.form.get('price_per_unit')
        }
        product_id = products_dao.insert_new_product(connection, request_payload)
        return jsonify({'product_id': product_id}), 200
    except Exception as e:
        print(f"Error adding product: {str(e)}")
        return jsonify({'error': str(e)}), 500
    finally:
        connection.close()


@app.route('/insertOrder', methods=['POST'])
def insert_order():
    connection = get_connection()
    try:
        request_payload = json.loads(request.form['data'])
        order_id = orders_dao.insert_order(connection, request_payload)
        return jsonify({'order_id': order_id}), 200
    except Exception as e:
        print(f"Error inserting order: {str(e)}")
        return jsonify({'error': str(e)}), 500
    finally:
        connection.close()


@app.route('/deleteProduct', methods=['POST'])
def delete_product():
    connection = get_connection()
    try:
        p_id = request.form.get('product_id')
        if not p_id:
            return jsonify({'error': 'product_id is required'}), 400
        return_id = products_dao.delete_product(connection, p_id)
        return jsonify({'product_id': return_id})
    except Exception as e:
        print(f"Error deleting product: {str(e)}")
        return jsonify({'error': str(e)}), 500
    finally:
        connection.close()


if __name__ == '__main__':
    print("Starting Python Flask Server...")
    app.run(port=5000, debug=True)